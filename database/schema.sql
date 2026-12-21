-- ==========================================================================
-- PLACEMENT AI — Complete PostgreSQL Schema (15 Tables + Alembic)
-- Synced directly with backend/app/models/entities.py
--
-- DBeaver Execution Steps:
--   1. Connect to PostgreSQL (localhost:5432) using your postgres credentials.
--   2. Run: CREATE DATABASE placement_ai;
--   3. Switch active database to 'placement_ai', open SQL Editor, and Execute Script (Alt+X).
--   4. Execute database/seed_data.sql for demo users, career roles, questions & coding problems.
-- ==========================================================================

CREATE TABLE IF NOT EXISTS coding_problems (
	id VARCHAR(36) NOT NULL, 
	slug VARCHAR(120) NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	difficulty VARCHAR(32) NOT NULL DEFAULT 'medium',
	topic VARCHAR(80) NOT NULL DEFAULT 'Arrays & Hashing',
	company_tags JSON NOT NULL DEFAULT '[]',
	description TEXT NOT NULL DEFAULT '',
	examples JSON NOT NULL DEFAULT '[]',
	constraints JSON NOT NULL DEFAULT '[]',
	starter_code JSON NOT NULL DEFAULT '{}',
	test_cases JSON NOT NULL DEFAULT '[]',
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id)
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_coding_problems_slug ON coding_problems (slug);

CREATE TABLE IF NOT EXISTS users (
	id VARCHAR(36) NOT NULL, 
	email VARCHAR(255) NOT NULL, 
	password_hash VARCHAR(255) NOT NULL, 
	full_name VARCHAR(160) NOT NULL, 
	role VARCHAR(32) NOT NULL DEFAULT 'student',
	college_name VARCHAR(200) NOT NULL DEFAULT 'SRIT Campus',
	department VARCHAR(120) NOT NULL DEFAULT 'Computer Science & Engineering',
	graduation_year INTEGER NOT NULL DEFAULT 2027,
	cgpa FLOAT NOT NULL DEFAULT 8.0,
	target_roles JSON NOT NULL DEFAULT '[]',
	bio TEXT NOT NULL DEFAULT '',
	linkedin_url VARCHAR(255) NOT NULL DEFAULT '',
	github_url VARCHAR(255) NOT NULL DEFAULT '',
	preferences JSON NOT NULL DEFAULT '{}',
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id)
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email);
CREATE INDEX IF NOT EXISTS ix_users_role ON users (role);

CREATE TABLE IF NOT EXISTS audit_logs (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36), 
	action VARCHAR(100) NOT NULL, 
	resource VARCHAR(120) NOT NULL DEFAULT '',
	details JSON NOT NULL DEFAULT '{}',
	ip_address VARCHAR(64) NOT NULL DEFAULT '',
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_audit_logs_user_id ON audit_logs (user_id);

CREATE TABLE IF NOT EXISTS code_submissions (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	problem_id VARCHAR(36) NOT NULL, 
	language VARCHAR(32) NOT NULL, 
	source_code TEXT NOT NULL, 
	status VARCHAR(40) NOT NULL DEFAULT 'pending',
	passed_count INTEGER NOT NULL DEFAULT 0,
	total_count INTEGER NOT NULL DEFAULT 0,
	test_results JSON NOT NULL DEFAULT '[]',
	execution_time_ms FLOAT, 
	stdout TEXT NOT NULL DEFAULT '',
	stderr TEXT NOT NULL DEFAULT '',
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(problem_id) REFERENCES coding_problems (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_code_submissions_problem_id ON code_submissions (problem_id);
CREATE INDEX IF NOT EXISTS ix_code_submissions_user_id ON code_submissions (user_id);

CREATE TABLE IF NOT EXISTS job_roles (
	id VARCHAR(36) NOT NULL, 
	slug VARCHAR(80) NOT NULL, 
	title VARCHAR(160) NOT NULL, 
	category VARCHAR(80) NOT NULL DEFAULT 'Software Engineering',
	description TEXT NOT NULL DEFAULT '',
	required_skills JSON NOT NULL DEFAULT '[]',
	experience_levels JSON NOT NULL DEFAULT '[]',
	is_custom BOOLEAN NOT NULL DEFAULT FALSE,
	created_by_user_id VARCHAR(36), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_job_roles_slug ON job_roles (slug);

CREATE TABLE IF NOT EXISTS placement_campaigns (
	id VARCHAR(36) NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	description TEXT NOT NULL DEFAULT '',
	target_department VARCHAR(120) NOT NULL DEFAULT 'All Departments',
	target_role VARCHAR(120) NOT NULL DEFAULT 'Full Stack Developer',
	company_focus VARCHAR(120) NOT NULL DEFAULT 'General',
	deadline TIMESTAMP WITH TIME ZONE, 
	status VARCHAR(32) NOT NULL DEFAULT 'active',
	created_by_id VARCHAR(36), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(created_by_id) REFERENCES users (id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS question_bank (
	id VARCHAR(36) NOT NULL, 
	title VARCHAR(200) NOT NULL, 
	question_text TEXT NOT NULL, 
	category VARCHAR(64) NOT NULL DEFAULT 'Technical',
	role_slug VARCHAR(80) NOT NULL DEFAULT 'full-stack-developer',
	company_tag VARCHAR(80) NOT NULL DEFAULT 'General',
	difficulty VARCHAR(32) NOT NULL DEFAULT 'medium',
	key_concepts JSON NOT NULL DEFAULT '[]',
	sample_answer TEXT NOT NULL DEFAULT '',
	is_ai_generated BOOLEAN NOT NULL DEFAULT TRUE,
	created_by_user_id VARCHAR(36), 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(created_by_user_id) REFERENCES users (id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_question_bank_category ON question_bank (category);
CREATE INDEX IF NOT EXISTS ix_question_bank_company_tag ON question_bank (company_tag);
CREATE INDEX IF NOT EXISTS ix_question_bank_difficulty ON question_bank (difficulty);
CREATE INDEX IF NOT EXISTS ix_question_bank_role_slug ON question_bank (role_slug);

CREATE TABLE IF NOT EXISTS resumes (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	filename VARCHAR(255) NOT NULL, 
	file_type VARCHAR(16) NOT NULL, 
	file_size INTEGER NOT NULL DEFAULT 0,
	stored_path VARCHAR(500) NOT NULL, 
	raw_text TEXT NOT NULL DEFAULT '',
	extracted_data JSON NOT NULL DEFAULT '{}',
	ai_analysis JSON NOT NULL DEFAULT '{}',
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_resumes_user_id ON resumes (user_id);

CREATE TABLE IF NOT EXISTS campaign_assignments (
	id VARCHAR(36) NOT NULL, 
	campaign_id VARCHAR(36) NOT NULL, 
	student_id VARCHAR(36) NOT NULL, 
	status VARCHAR(32) NOT NULL DEFAULT 'assigned',
	score FLOAT, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(campaign_id) REFERENCES placement_campaigns (id) ON DELETE CASCADE, 
	FOREIGN KEY(student_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_campaign_assignments_campaign_id ON campaign_assignments (campaign_id);
CREATE INDEX IF NOT EXISTS ix_campaign_assignments_student_id ON campaign_assignments (student_id);

CREATE TABLE IF NOT EXISTS interview_sessions (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	resume_id VARCHAR(36), 
	job_role_id VARCHAR(36), 
	role_title VARCHAR(160) NOT NULL, 
	company_name VARCHAR(120) NOT NULL DEFAULT '',
	job_description TEXT NOT NULL DEFAULT '',
	selected_skills JSON NOT NULL DEFAULT '[]',
	experience_level VARCHAR(64) NOT NULL DEFAULT 'Fresher / Entry',
	interview_category VARCHAR(64) NOT NULL DEFAULT 'mixed',
	difficulty VARCHAR(32) NOT NULL DEFAULT 'adaptive',
	mode VARCHAR(32) NOT NULL DEFAULT 'hybrid',
	interviewer_profile VARCHAR(48) NOT NULL DEFAULT 'male-hr',
	interviewer_personality VARCHAR(32) NOT NULL DEFAULT 'hr',
	target_duration_minutes INTEGER NOT NULL DEFAULT 15,
	total_questions INTEGER NOT NULL DEFAULT 6,
	current_question_index INTEGER NOT NULL DEFAULT 0,
	status VARCHAR(32) NOT NULL DEFAULT 'configured',
	overall_score FLOAT,
	technical_score FLOAT, 
	relevance_score FLOAT, 
	completeness_score FLOAT, 
	communication_score FLOAT, 
	problem_solving_score FLOAT, 
	started_at TIMESTAMP WITH TIME ZONE, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	duration_seconds INTEGER NOT NULL DEFAULT 0,
	visual_metrics JSON NOT NULL DEFAULT '{}',
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(resume_id) REFERENCES resumes (id) ON DELETE SET NULL, 
	FOREIGN KEY(job_role_id) REFERENCES job_roles (id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_interview_sessions_status ON interview_sessions (status);
CREATE INDEX IF NOT EXISTS ix_interview_sessions_user_id ON interview_sessions (user_id);

CREATE TABLE IF NOT EXISTS question_bookmarks (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	question_id VARCHAR(36) NOT NULL, 
	notes TEXT NOT NULL DEFAULT '',
	practiced_count INTEGER NOT NULL DEFAULT 0,
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	CONSTRAINT uq_user_question UNIQUE (user_id, question_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(question_id) REFERENCES question_bank (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_question_bookmarks_question_id ON question_bookmarks (question_id);
CREATE INDEX IF NOT EXISTS ix_question_bookmarks_user_id ON question_bookmarks (user_id);

CREATE TABLE IF NOT EXISTS interview_reports (
	id VARCHAR(36) NOT NULL, 
	session_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	overall_score FLOAT NOT NULL DEFAULT 0.0,
	strengths JSON NOT NULL DEFAULT '[]',
	weaknesses JSON NOT NULL DEFAULT '[]',
	skill_gaps JSON NOT NULL DEFAULT '[]',
	learning_recommendations JSON NOT NULL DEFAULT '[]',
	executive_summary TEXT NOT NULL DEFAULT '',
	readiness_verdict VARCHAR(80) NOT NULL DEFAULT 'Needs Practice',
	ai_provider_used VARCHAR(64) NOT NULL DEFAULT '',
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(session_id) REFERENCES interview_sessions (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_interview_reports_session_id ON interview_reports (session_id);
CREATE INDEX IF NOT EXISTS ix_interview_reports_user_id ON interview_reports (user_id);

CREATE TABLE IF NOT EXISTS interview_turns (
	id VARCHAR(36) NOT NULL, 
	session_id VARCHAR(36) NOT NULL, 
	turn_number INTEGER NOT NULL, 
	question_text TEXT NOT NULL, 
	question_type VARCHAR(48) NOT NULL DEFAULT 'technical',
	difficulty_level VARCHAR(32) NOT NULL DEFAULT 'medium',
	interviewer_emotion VARCHAR(32) NOT NULL DEFAULT 'attentive',
	conversational_reaction TEXT NOT NULL DEFAULT '',
	expected_concepts JSON NOT NULL DEFAULT '[]',
	answer_text TEXT, 
	answer_mode VARCHAR(24) NOT NULL DEFAULT 'text',
	technical_accuracy FLOAT, 
	relevance FLOAT, 
	completeness FLOAT, 
	communication_clarity FLOAT, 
	problem_solving FLOAT, 
	weighted_score FLOAT, 
	correct_concepts JSON NOT NULL DEFAULT '[]',
	missing_concepts JSON NOT NULL DEFAULT '[]',
	incorrect_info JSON NOT NULL DEFAULT '[]',
	improved_sample_answer TEXT NOT NULL DEFAULT '',
	explanation TEXT NOT NULL DEFAULT '',
	suggested_next_topic VARCHAR(160) NOT NULL DEFAULT '',
	follow_up_triggered BOOLEAN NOT NULL DEFAULT FALSE,
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	answered_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(session_id) REFERENCES interview_sessions (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_interview_turns_session_id ON interview_turns (session_id);

CREATE TABLE IF NOT EXISTS improvement_plans (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	source_report_id VARCHAR(36), 
	weak_skills JSON NOT NULL DEFAULT '[]',
	recommended_topics JSON NOT NULL DEFAULT '[]',
	daily_plan_summary TEXT NOT NULL DEFAULT '',
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(source_report_id) REFERENCES interview_reports (id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS ix_improvement_plans_user_id ON improvement_plans (user_id);

CREATE TABLE IF NOT EXISTS improvement_tasks (
	id VARCHAR(36) NOT NULL, 
	plan_id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	day_number INTEGER NOT NULL DEFAULT 1,
	title VARCHAR(200) NOT NULL, 
	skill_tag VARCHAR(80) NOT NULL DEFAULT 'General',
	task_type VARCHAR(40) NOT NULL DEFAULT 'practice',
	description TEXT NOT NULL DEFAULT '',
	is_completed BOOLEAN NOT NULL DEFAULT FALSE,
	completed_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
	PRIMARY KEY (id), 
	FOREIGN KEY(plan_id) REFERENCES improvement_plans (id) ON DELETE CASCADE, 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS ix_improvement_tasks_plan_id ON improvement_tasks (plan_id);
CREATE INDEX IF NOT EXISTS ix_improvement_tasks_user_id ON improvement_tasks (user_id);

CREATE TABLE IF NOT EXISTS alembic_version (
    version_num VARCHAR(32) NOT NULL,
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);
INSERT INTO alembic_version (version_num) VALUES ('0001_initial') ON CONFLICT DO NOTHING;
