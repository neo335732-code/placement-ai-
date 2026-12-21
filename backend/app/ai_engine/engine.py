import json
from typing import Any

from app.ai_engine.llm_client import LLMClient
from app.ai_engine.prompts import (
    ANSWER_EVALUATOR_SYSTEM,
    IMPROVEMENT_PLAN_SYSTEM,
    JOB_ANALYSER_SYSTEM,
    QUESTION_GENERATOR_SYSTEM,
    REPORT_GENERATOR_SYSTEM,
    RESUME_ANALYSER_SYSTEM,
)
from app.ai_engine.schemas import (
    AIAnswerEvaluationSchema,
    AIGeneratedQuestionSchema,
    AIImprovementPlanSchema,
    AIInterviewReportSchema,
    AIJobAnalysisSchema,
    AIResumeAnalysisSchema,
)


def compute_weighted_score(ev: AIAnswerEvaluationSchema) -> float:
    """Weighted rubric:
    Technical accuracy: 35%
    Relevance: 25%
    Completeness: 20%
    Communication clarity: 10%
    Problem-solving: 10%
    """
    score = (
        0.35 * ev.technical_accuracy
        + 0.25 * ev.relevance
        + 0.20 * ev.completeness
        + 0.10 * ev.communication_clarity
        + 0.10 * ev.problem_solving
    )
    return round(min(100.0, max(0.0, score)), 2)


def resolve_next_difficulty(current: str, weighted_score: float, adjustment: str) -> str:
    alias_map = {"beginner": "easy", "intermediate": "medium", "advanced": "hard"}
    levels = ["easy", "medium", "hard"]
    mapped = alias_map.get(current, current)
    norm = mapped if mapped in levels else "medium"
    idx = levels.index(norm)
    if adjustment == "increase" or weighted_score >= 82.0:
        idx = min(len(levels) - 1, idx + 1)
    elif adjustment == "decrease" or weighted_score < 52.0:
        idx = max(0, idx - 1)
    return levels[idx]


class PlacementAIEngine:
    """Coordinates all 8 AI modules using structured JSON output from LLMClient."""

    def __init__(self, llm_client: LLMClient):
        self.llm = llm_client

    async def analyze_resume(self, raw_text: str, baseline_fields: dict[str, Any]) -> AIResumeAnalysisSchema:
        prompt = (
            "Analyze this candidate resume text and baseline extracted fields.\n\n"
            f"Baseline Fields:\n{json.dumps(baseline_fields, indent=2)}\n\n"
            f"Raw Resume Text:\n{raw_text[:12000]}"
        )
        return await self.llm.generate_structured(
            RESUME_ANALYSER_SYSTEM, prompt, AIResumeAnalysisSchema, temperature=0.2
        )

    async def analyze_job_description(
        self, role_title: str, company_name: str, job_description: str, skills: list[str]
    ) -> AIJobAnalysisSchema:
        prompt = (
            f"Role: {role_title}\n"
            f"Company: {company_name or 'General Tech Placement'}\n"
            f"Selected Skills: {', '.join(skills)}\n"
            f"Job Description:\n{job_description[:6000]}"
        )
        return await self.llm.generate_structured(
            JOB_ANALYSER_SYSTEM, prompt, AIJobAnalysisSchema, temperature=0.25
        )

    async def generate_next_question(
        self,
        *,
        role_title: str,
        company_name: str,
        interview_category: str,
        difficulty_level: str,
        experience_level: str,
        selected_skills: list[str],
        job_description: str,
        resume_summary: dict[str, Any] | None,
        prior_turns: list[dict[str, Any]],
        turn_number: int,
        total_questions: int,
        interviewer_name: str = "Ananya Iyer",
        interviewer_personality: str = "hr",
        candidate_name: str = "",
    ) -> AIGeneratedQuestionSchema:
        history_text = json.dumps(prior_turns[-10:], indent=2) if prior_turns else "[]"
        resume_json = json.dumps(resume_summary or {}, indent=2)[:4000]
        prompt = (
            f"Interviewer Identity: {interviewer_name} | Personality Style: {interviewer_personality}\n"
            f"Candidate Name: {candidate_name or 'Candidate'}\n"
            f"Turn {turn_number} of {total_questions}.\n"
            f"Role: {role_title} | Company: {company_name or 'General'}\n"
            f"Category: {interview_category} | Difficulty: {difficulty_level} | Experience: {experience_level}\n"
            f"Focus Skills: {', '.join(selected_skills)}\n"
            f"Job Description Excerpt: {job_description[:2000]}\n"
            f"Candidate Resume Context:\n{resume_json}\n"
            f"Complete Prior Conversation Memory (NEVER repeat; build naturally on student answers):\n{history_text}\n"
        )
        if turn_number == 1:
            prompt += (
                "\nThis is Turn 1. Include a warm, realistic human greeting and interview introduction inside "
                "`interviewer_transition` (set `interviewer_emotion='greeting'`), and ask an engaging opening question."
            )
        return await self.llm.generate_structured(
            QUESTION_GENERATOR_SYSTEM, prompt, AIGeneratedQuestionSchema, temperature=0.45
        )

    async def evaluate_answer(
        self,
        *,
        role_title: str,
        question_text: str,
        question_type: str,
        difficulty_level: str,
        expected_concepts: list[str],
        answer_text: str,
        allow_follow_up: bool,
        interviewer_personality: str = "hr",
        prior_turns: list[dict[str, Any]] | None = None,
    ) -> AIAnswerEvaluationSchema:
        prior_json = json.dumps((prior_turns or [])[-6:], indent=2)
        prompt = (
            f"Target Role: {role_title} | Interviewer Personality: {interviewer_personality}\n"
            f"Recent Conversation Context:\n{prior_json}\n\n"
            f"Current Question ({question_type}, {difficulty_level}): {question_text}\n"
            f"Expected Concepts: {', '.join(expected_concepts)}\n"
            f"Allow Follow-Up Question: {allow_follow_up}\n\n"
            f"Candidate Response:\n{answer_text}"
        )
        return await self.llm.generate_structured(
            ANSWER_EVALUATOR_SYSTEM, prompt, AIAnswerEvaluationSchema, temperature=0.25
        )

    async def generate_report(
        self,
        *,
        role_title: str,
        company_name: str,
        overall_score: float,
        dimension_scores: dict[str, float],
        turns_summary: list[dict[str, Any]],
    ) -> AIInterviewReportSchema:
        prompt = (
            f"Role: {role_title} | Company: {company_name or 'General'}\n"
            f"Overall Score: {overall_score}\n"
            f"Dimension Scores: {json.dumps(dimension_scores)}\n"
            f"Interview Turns & Evaluations:\n{json.dumps(turns_summary, indent=2)[:9000]}"
        )
        return await self.llm.generate_structured(
            REPORT_GENERATOR_SYSTEM, prompt, AIInterviewReportSchema, temperature=0.25
        )

    async def generate_improvement_plan(
        self,
        *,
        role_title: str,
        weak_skills: list[str],
        report_summary: str,
        skill_gaps: list[str],
    ) -> AIImprovementPlanSchema:
        prompt = (
            f"Target Role: {role_title}\n"
            f"Weak Skills Detected: {', '.join(weak_skills)}\n"
            f"Skill Gaps: {', '.join(skill_gaps)}\n"
            f"Executive Summary: {report_summary}\n"
            "Generate a 7-day actionable daily improvement plan."
        )
        return await self.llm.generate_structured(
            IMPROVEMENT_PLAN_SYSTEM, prompt, AIImprovementPlanSchema, temperature=0.3
        )
