from pydantic import BaseModel, Field


class ResumeProjectItem(BaseModel):
    name: str
    tech_stack: list[str] = Field(default_factory=list)
    summary: str = ""


class AIResumeExtractedSchema(BaseModel):
    student_name: str = ""
    education: list[str] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    programming_languages: list[str] = Field(default_factory=list)
    projects: list[ResumeProjectItem] = Field(default_factory=list)
    internships: list[str] = Field(default_factory=list)
    experience: list[str] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)


class AIResumeAnalysisSchema(BaseModel):
    extracted: AIResumeExtractedSchema
    technical_questions: list[str] = Field(default_factory=list)
    project_questions: list[str] = Field(default_factory=list)
    skill_questions: list[str] = Field(default_factory=list)
    recommended_roles: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    ats_readiness_score: float = Field(default=0.0, ge=0.0, le=100.0)
    summary: str = ""


class AIJobAnalysisSchema(BaseModel):
    core_competencies: list[str] = Field(default_factory=list)
    focus_topics: list[str] = Field(default_factory=list)
    recommended_difficulty: str = "medium"
    interview_strategy: str = ""


class AIGeneratedQuestionSchema(BaseModel):
    question_text: str
    question_type: str = "technical"
    difficulty_level: str = "medium"
    expected_concepts: list[str] = Field(default_factory=list)
    interviewer_transition: str = ""
    interviewer_emotion: str = "attentive"  # greeting | attentive | inquisitive | skeptical | serious | concerned | disapproving | encouraging


class AIAnswerEvaluationSchema(BaseModel):
    technical_accuracy: float = Field(ge=0.0, le=100.0)
    relevance: float = Field(ge=0.0, le=100.0)
    completeness: float = Field(ge=0.0, le=100.0)
    communication_clarity: float = Field(ge=0.0, le=100.0)
    problem_solving: float = Field(ge=0.0, le=100.0)
    correct_concepts: list[str] = Field(default_factory=list)
    missing_concepts: list[str] = Field(default_factory=list)
    incorrect_info: list[str] = Field(default_factory=list)
    improved_sample_answer: str = ""
    explanation: str = ""
    suggested_next_topic: str = ""
    conversational_reaction: str = ""
    interviewer_emotion: str = "approving"  # approving | encouraging | thoughtful | inquisitive | skeptical | concerned | serious | disapproving | corrective
    should_follow_up: bool = False
    follow_up_question: str | None = None
    follow_up_expected_concepts: list[str] = Field(default_factory=list)
    difficulty_adjustment: str = "maintain"  # increase | maintain | decrease


class AIInterviewReportSchema(BaseModel):
    strengths: list[str] = Field(default_factory=list)
    weaknesses: list[str] = Field(default_factory=list)
    skill_gaps: list[str] = Field(default_factory=list)
    learning_recommendations: list[str] = Field(default_factory=list)
    executive_summary: str = ""
    readiness_verdict: str = "Developing"


class AIPlanTaskItem(BaseModel):
    day_number: int = Field(ge=1, le=30)
    title: str
    skill_tag: str
    task_type: str = "practice"
    description: str


class AIImprovementPlanSchema(BaseModel):
    weak_skills: list[str] = Field(default_factory=list)
    recommended_topics: list[str] = Field(default_factory=list)
    daily_plan_summary: str = ""
    tasks: list[AIPlanTaskItem] = Field(default_factory=list)
