-- LanceHub local demo data for phpMyAdmin.
-- Import only into a local/test database after running the Laravel migrations.
-- Re-importing replaces records attached to these reserved demo.*@lancehub.test accounts;
-- it does not delete records belonging to other accounts.
-- Every demo account password is: DemoPass123!

SET NAMES utf8mb4;
START TRANSACTION;

-- Remove prior demo rows in dependency order so this script can be imported again.
DELETE FROM submissions WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test') OR assessment_id IN (SELECT a.id FROM assessments a JOIN lessons l ON l.id = a.lesson_id JOIN courses c ON c.id = l.course_id WHERE c.teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test'));
DELETE FROM ai_messages WHERE conversation_id IN (SELECT id FROM ai_conversations WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test'));
DELETE FROM lesson_progress WHERE enrollment_id IN (SELECT e.id FROM enrollments e WHERE e.student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test') OR e.course_id IN (SELECT c.id FROM courses c WHERE c.teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test')));
DELETE FROM course_reviews WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test') OR course_id IN (SELECT id FROM courses WHERE teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test'));
DELETE FROM instructor_reviews WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test') OR teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test');
DELETE FROM enrollments WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test') OR course_id IN (SELECT id FROM courses WHERE teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test'));
DELETE FROM payments WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test') OR course_id IN (SELECT id FROM courses WHERE teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test'));
DELETE FROM assessments WHERE lesson_id IN (SELECT l.id FROM lessons l JOIN courses c ON c.id = l.course_id WHERE c.teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test'));
DELETE FROM ai_conversations WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test');
DELETE FROM lessons WHERE course_id IN (SELECT id FROM courses WHERE teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test'));
DELETE FROM courses WHERE teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test');
DELETE FROM users WHERE email LIKE 'demo.student.%@lancehub.test' OR email LIKE 'demo.teacher.%@lancehub.test' OR email = 'demo.admin@lancehub.test';

INSERT INTO users (name, email, password, role, avatar, bio, specialization, approval_status, is_active, created_at, updated_at) VALUES
('LanceHub Demo Admin', 'demo.admin@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'admin', NULL, NULL, NULL, NULL, 1, '2026-01-05 09:00:00', NOW()),
('Samer Haddad', 'demo.teacher.samer@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=12', 'Freelance strategist helping independent professionals build a steady client pipeline.', 'Freelance Business', 'approved', 1, '2025-04-10 10:00:00', NOW()),
('Rania Saleh', 'demo.teacher.rania@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=47', 'Product designer and brand consultant. I teach practical design workflows used with real clients.', 'UX & Brand Design', 'approved', 1, '2025-05-18 12:30:00', NOW()),
('Omar Nasser', 'demo.teacher.omar@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=13', 'Writer and content consultant focused on clear, useful client communication.', 'Content Writing', 'pending', 1, '2026-12-01 08:15:00', NOW()),
('Noor Khalil', 'demo.teacher.noor@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=44', 'Motion designer creating short-form product stories and explainers.', 'Motion Design', 'rejected', 1, '2026-11-12 14:00:00', NOW()),
('Kareem Odeh', 'demo.teacher.kareem@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=15', 'Photographer and visual storyteller with a focus on commercial work.', 'Photography', 'approved', 0, '2025-08-06 11:20:00', NOW()),
('Layla Ahmad', 'demo.student.layla@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=5', NULL, NULL, NULL, 1, '2026-01-12 09:00:00', NOW()),
('Yazan Ali', 'demo.student.yazan@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=11', NULL, NULL, NULL, 1, '2026-02-02 13:00:00', NOW()),
('Hala Mansour', 'demo.student.hala@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=32', NULL, NULL, NULL, 1, '2026-02-18 16:00:00', NOW()),
('Adam Qasem', 'demo.student.adam@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=14', NULL, NULL, NULL, 1, '2026-03-05 10:30:00', NOW()),
('Mira Tawalbeh', 'demo.student.mira@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=49', NULL, NULL, NULL, 1, '2026-03-21 15:40:00', NOW()),
('Zaid Ibrahim', 'demo.student.zaid@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=8', NULL, NULL, NULL, 1, '2026-04-02 08:50:00', NOW());

SET @samer = (SELECT id FROM users WHERE email = 'demo.teacher.samer@lancehub.test');
SET @rania = (SELECT id FROM users WHERE email = 'demo.teacher.rania@lancehub.test');
SET @omar = (SELECT id FROM users WHERE email = 'demo.teacher.omar@lancehub.test');
SET @kareem = (SELECT id FROM users WHERE email = 'demo.teacher.kareem@lancehub.test');
SET @layla = (SELECT id FROM users WHERE email = 'demo.student.layla@lancehub.test');
SET @yazan = (SELECT id FROM users WHERE email = 'demo.student.yazan@lancehub.test');
SET @hala = (SELECT id FROM users WHERE email = 'demo.student.hala@lancehub.test');
SET @adam = (SELECT id FROM users WHERE email = 'demo.student.adam@lancehub.test');
SET @mira = (SELECT id FROM users WHERE email = 'demo.student.mira@lancehub.test');
SET @zaid = (SELECT id FROM users WHERE email = 'demo.student.zaid@lancehub.test');

INSERT INTO courses (teacher_id, title, description, thumbnail, learning_outcomes, level, price, is_published, created_at, updated_at) VALUES
(@samer, 'Build a Reliable Freelance Client Pipeline', 'Create a repeatable system for finding suitable clients, starting useful conversations, and turning discovery calls into clear next steps.', 'preset:1', 'Define your ideal client\nBuild a prospect list\nWrite a relevant outreach message\nRun a focused discovery call', 'intermediate', 49.00, 1, '2026-01-10 09:00:00', NOW()),
(@samer, 'Write Proposals Clients Can Say Yes To', 'A practical guide to project scoping, pricing, and writing proposals that make the value and next step easy to understand.', 'preset:2', 'Scope client needs\nChoose a pricing model\nPresent a clear project plan', 'beginner', 0.00, 1, '2026-02-02 10:00:00', NOW()),
(@rania, 'UX Research for Real Client Projects', 'Plan lightweight research, interview users, and turn observations into product decisions your client can act on.', 'preset:3', 'Plan a research sprint\nWrite neutral interview questions\nGroup findings into themes\nPresent actionable recommendations', 'intermediate', 65.00, 1, '2026-02-19 11:00:00', NOW()),
(@rania, 'Brand Identity Systems from Brief to Handoff', 'Build a coherent visual identity and hand it over with the files and usage guidance a client needs.', 'preset:4', 'Interpret a creative brief\nBuild a flexible visual system\nPrepare a professional handoff', 'advanced', 35.00, 1, '2026-03-01 12:00:00', NOW()),
(@rania, 'Portfolio Case Studies That Tell a Clear Story', 'Turn completed work into concise case studies that explain the challenge, your decisions, and the outcome.', 'preset:5', 'Select strong portfolio work\nExplain your process\nWrite clear project outcomes', 'beginner', 0.00, 1, '2026-03-19 13:00:00', NOW()),
(@omar, 'Writing for Digital Products', 'Draft helpful interface copy and product content. This course is still being prepared for review.', 'preset:6', 'Write clear interface messages\nCreate a content checklist', 'beginner', 25.00, 0, '2026-11-20 08:00:00', NOW()),
(@kareem, 'Product Photography: Studio to Edit', 'A draft course covering light, composition, and a repeatable editing workflow.', 'preset:7', 'Shape a simple lighting setup\nCompose a product image\nPrepare files for delivery', 'intermediate', 55.00, 1, '2026-10-02 10:00:00', NOW());

SET @c1 = (SELECT id FROM courses WHERE title = 'Build a Reliable Freelance Client Pipeline' AND teacher_id = @samer);
SET @c2 = (SELECT id FROM courses WHERE title = 'Write Proposals Clients Can Say Yes To' AND teacher_id = @samer);
SET @c3 = (SELECT id FROM courses WHERE title = 'UX Research for Real Client Projects' AND teacher_id = @rania);
SET @c4 = (SELECT id FROM courses WHERE title = 'Brand Identity Systems from Brief to Handoff' AND teacher_id = @rania);
SET @c5 = (SELECT id FROM courses WHERE title = 'Portfolio Case Studies That Tell a Clear Story' AND teacher_id = @rania);
SET @c6 = (SELECT id FROM courses WHERE title = 'Writing for Digital Products' AND teacher_id = @omar);
SET @c7 = (SELECT id FROM courses WHERE title = 'Product Photography: Studio to Edit' AND teacher_id = @kareem);

INSERT INTO lessons (course_id, title, content, video_url, attachments, duration_seconds, position, is_published, created_at, updated_at) VALUES
(@c1, 'Position Your Freelance Offer', 'Identify the client, problem, and outcome your service is best suited to deliver.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', '[{"name":"Offer worksheet.pdf","url":"https://example.com/demo/offer-worksheet.pdf","size":245000}]', 720, 1, 1, NOW(), NOW()),
(@c1, 'Find and Qualify Prospects', 'Build a small, relevant list and check fit before reaching out.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 960, 2, 1, NOW(), NOW()),
(@c1, 'Write a Useful First Message', 'Use context and a specific observation to open a conversation without a generic pitch.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 840, 3, 1, NOW(), NOW()),
(@c1, 'Discovery Call Practice', 'Draft lesson: prepare an agenda and follow-up notes for a first client call.', NULL, NULL, 600, 4, 0, NOW(), NOW()),
(@c2, 'Understand the Project Brief', 'Turn the request into a list of goals, constraints, and open questions.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 600, 1, 1, NOW(), NOW()),
(@c2, 'Scope and Price the Work', 'Compare fixed-price and hourly approaches, then explain your recommendation.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 900, 2, 1, NOW(), NOW()),
(@c2, 'Present the Proposal', 'Organize the proposal around outcomes, milestones, assumptions, and a clear approval step.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 780, 3, 1, NOW(), NOW()),
(@c3, 'Plan a Lightweight Research Sprint', 'Choose a decision to inform and match research activities to the time available.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 840, 1, 1, NOW(), NOW()),
(@c3, 'Interview Users Without Leading Them', 'Practice open-ended questions and follow-up prompts that uncover user behavior.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 1020, 2, 1, NOW(), NOW()),
(@c3, 'Synthesize Evidence into Themes', 'Move from notes to patterns, evidence, and recommendations.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 960, 3, 1, NOW(), NOW()),
(@c4, 'Read the Brand Brief', 'Extract audience, positioning, constraints, and success criteria before sketching.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 750, 1, 1, NOW(), NOW()),
(@c4, 'Build a Flexible Identity System', 'Develop a logo, color, and type system that works across common client touchpoints.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 1140, 2, 1, NOW(), NOW()),
(@c4, 'Prepare the Client Handoff', 'Package source files and write concise usage notes for a smooth handoff.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 720, 3, 1, NOW(), NOW()),
(@c5, 'Choose the Right Project', 'Select a project with a clear challenge and enough evidence to tell the story.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 600, 1, 1, NOW(), NOW()),
(@c5, 'Write the Case Study', 'Explain your role, decisions, constraints, and results in a focused narrative.', 'https://www.youtube.com/watch?v=ysz5S6PUM-U', NULL, 960, 2, 1, NOW(), NOW()),
(@c6, 'Content Principles for Interfaces', 'Draft lesson for the course review queue.', NULL, NULL, 780, 1, 0, NOW(), NOW()),
(@c7, 'Shape and Soften Light', 'Draft lesson for the instructor workspace preview.', NULL, NULL, 900, 1, 0, NOW(), NOW());

SET @l1 = (SELECT id FROM lessons WHERE course_id = @c1 AND position = 1);
SET @l2 = (SELECT id FROM lessons WHERE course_id = @c1 AND position = 2);
SET @l3 = (SELECT id FROM lessons WHERE course_id = @c1 AND position = 3);
SET @l4 = (SELECT id FROM lessons WHERE course_id = @c2 AND position = 1);
SET @l5 = (SELECT id FROM lessons WHERE course_id = @c3 AND position = 1);
SET @l6 = (SELECT id FROM lessons WHERE course_id = @c4 AND position = 1);

INSERT INTO payments (student_id, course_id, amount, currency, payment_method, transaction_id, status, paid_at, created_at, updated_at) VALUES
(@layla, @c1, 49.00, 'JOD', 'test_card', 'DEMO-LAYLA-CLIENTS-001', 'succeeded', '2026-04-10 09:20:00', NOW(), NOW()),
(@yazan, @c1, 49.00, 'JOD', 'test_card', 'DEMO-YAZAN-CLIENTS-002', 'succeeded', '2026-04-12 10:10:00', NOW(), NOW()),
(@hala, @c1, 49.00, 'JOD', 'test_card', 'DEMO-HALA-CLIENTS-003', 'succeeded', '2026-04-15 13:45:00', NOW(), NOW()),
(@yazan, @c3, 65.00, 'JOD', 'test_card', 'DEMO-YAZAN-UX-004', 'succeeded', '2026-04-16 14:00:00', NOW(), NOW()),
(@mira, @c3, 65.00, 'JOD', 'test_card', 'DEMO-MIRA-UX-005', 'succeeded', '2026-04-17 11:25:00', NOW(), NOW()),
(@layla, @c3, 65.00, 'JOD', 'test_card', 'DEMO-LAYLA-UX-006', 'succeeded', '2026-04-18 16:30:00', NOW(), NOW()),
(@hala, @c4, 35.00, 'JOD', 'test_card', 'DEMO-HALA-BRAND-007', 'succeeded', '2026-04-19 12:05:00', NOW(), NOW()),
(@zaid, @c4, 35.00, 'JOD', 'test_card', 'DEMO-ZAID-BRAND-008', 'succeeded', '2026-04-20 08:55:00', NOW(), NOW()),
(@yazan, @c4, 35.00, 'JOD', 'test_card', 'DEMO-YAZAN-BRAND-009', 'succeeded', '2026-04-21 15:15:00', NOW(), NOW()),
(@adam, @c3, 65.00, 'JOD', 'test_card', 'DEMO-ADAM-UX-PENDING-010', 'pending', NULL, NOW(), NOW());

INSERT INTO enrollments (student_id, course_id, payment_id, status, enrolled_at, completed_at, created_at, updated_at) VALUES
(@layla, @c1, (SELECT id FROM payments WHERE transaction_id = 'DEMO-LAYLA-CLIENTS-001'), 'active', '2026-04-10 09:20:00', NULL, NOW(), NOW()),
(@yazan, @c1, (SELECT id FROM payments WHERE transaction_id = 'DEMO-YAZAN-CLIENTS-002'), 'active', '2026-04-12 10:10:00', NULL, NOW(), NOW()),
(@hala, @c1, (SELECT id FROM payments WHERE transaction_id = 'DEMO-HALA-CLIENTS-003'), 'completed', '2026-04-15 13:45:00', '2026-05-01 17:00:00', NOW(), NOW()),
(@layla, @c2, NULL, 'active', '2026-04-11 08:30:00', NULL, NOW(), NOW()),
(@adam, @c2, NULL, 'active', '2026-04-13 12:00:00', NULL, NOW(), NOW()),
(@yazan, @c3, (SELECT id FROM payments WHERE transaction_id = 'DEMO-YAZAN-UX-004'), 'active', '2026-04-16 14:00:00', NULL, NOW(), NOW()),
(@mira, @c3, (SELECT id FROM payments WHERE transaction_id = 'DEMO-MIRA-UX-005'), 'active', '2026-04-17 11:25:00', NULL, NOW(), NOW()),
(@layla, @c3, (SELECT id FROM payments WHERE transaction_id = 'DEMO-LAYLA-UX-006'), 'completed', '2026-04-18 16:30:00', '2026-05-04 12:00:00', NOW(), NOW()),
(@hala, @c4, (SELECT id FROM payments WHERE transaction_id = 'DEMO-HALA-BRAND-007'), 'active', '2026-04-19 12:05:00', NULL, NOW(), NOW()),
(@zaid, @c4, (SELECT id FROM payments WHERE transaction_id = 'DEMO-ZAID-BRAND-008'), 'active', '2026-04-20 08:55:00', NULL, NOW(), NOW()),
(@yazan, @c4, (SELECT id FROM payments WHERE transaction_id = 'DEMO-YAZAN-BRAND-009'), 'active', '2026-04-21 15:15:00', NULL, NOW(), NOW()),
(@adam, @c5, NULL, 'active', '2026-04-22 09:30:00', NULL, NOW(), NOW()),
(@mira, @c5, NULL, 'active', '2026-04-22 10:00:00', NULL, NOW(), NOW()),
(@zaid, @c5, NULL, 'active', '2026-04-23 14:00:00', NULL, NOW(), NOW());

INSERT INTO lesson_progress (enrollment_id, lesson_id, watched_seconds, is_completed, completed_at, created_at, updated_at) VALUES
((SELECT id FROM enrollments WHERE student_id=@layla AND course_id=@c1), @l1, 720, 1, '2026-04-11 10:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@layla AND course_id=@c1), @l2, 520, 0, NULL, NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@yazan AND course_id=@c1), @l1, 720, 1, '2026-04-13 12:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@yazan AND course_id=@c1), @l2, 960, 1, '2026-04-14 12:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@yazan AND course_id=@c1), @l3, 840, 1, '2026-04-15 12:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@hala AND course_id=@c1), @l1, 720, 1, '2026-04-16 09:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@hala AND course_id=@c1), @l2, 960, 1, '2026-04-17 09:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@hala AND course_id=@c1), @l3, 840, 1, '2026-04-18 09:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@layla AND course_id=@c2), @l4, 600, 1, '2026-04-12 10:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@yazan AND course_id=@c3), @l5, 500, 0, NULL, NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@layla AND course_id=@c3), @l5, 840, 1, '2026-04-19 10:00:00', NOW(), NOW()),
((SELECT id FROM enrollments WHERE student_id=@hala AND course_id=@c4), @l6, 750, 1, '2026-04-20 11:00:00', NOW(), NOW());

INSERT INTO course_reviews (student_id, course_id, rating, comment, created_at, updated_at) VALUES
(@layla, @c1, 5, 'Clear, practical steps. I used the outreach checklist the same week.', '2026-05-02 10:00:00', NOW()),
(@yazan, @c1, 4, 'Good structure and useful examples for getting started.', '2026-05-03 11:00:00', NOW()),
(@hala, @c1, 5, 'The discovery call framework made client conversations much easier.', '2026-05-04 12:00:00', NOW()),
(@layla, @c3, 5, 'The interview examples helped me improve my research plan.', '2026-05-05 14:00:00', NOW()),
(@mira, @c3, 4, 'Useful synthesis techniques and a strong project walkthrough.', '2026-05-06 09:00:00', NOW()),
(@hala, @c4, 5, 'The handoff checklist is excellent and easy to reuse.', '2026-05-07 16:00:00', NOW()),
(@zaid, @c4, 4, 'A thoughtful process from brief to final files.', '2026-05-08 13:00:00', NOW()),
(@adam, @c5, 5, 'Short, focused lessons that made my portfolio clearer.', '2026-05-09 10:30:00', NOW());

INSERT INTO instructor_reviews (student_id, teacher_id, rating, comment, created_at, updated_at) VALUES
(@layla, @samer, 5, 'Samer explains the client process in a direct and encouraging way.', '2026-05-02 10:20:00', NOW()),
(@yazan, @samer, 4, 'Helpful examples and a very clear teaching style.', '2026-05-03 11:20:00', NOW()),
(@hala, @samer, 5, 'The lessons are practical and thoughtfully organized.', '2026-05-04 12:20:00', NOW()),
(@layla, @rania, 5, 'Rania gives useful feedback and makes design decisions easier to understand.', '2026-05-05 14:20:00', NOW()),
(@mira, @rania, 4, 'A clear, supportive instructor with strong real-world examples.', '2026-05-06 09:20:00', NOW()),
(@zaid, @rania, 5, 'The course content is detailed without feeling overwhelming.', '2026-05-08 13:20:00', NOW());

INSERT INTO assessments (lesson_id, type, title, description, difficulty, questions, passing_score, time_limit_minutes, requirements, deliverables, evaluation_criteria, model_answer, due_date, max_grade, created_by_ai, is_published, created_at, updated_at) VALUES
(@l1, 'quiz', 'Positioning Fundamentals', 'Check your understanding of a focused freelance offer.', 'beginner', '[{"id":"q1","type":"mcq","question":"A useful freelance offer should clearly describe what?","options":["The client and outcome","Every tool you have used","Your full work history","A guaranteed result"],"correct_answer":"The client and outcome","points":10},{"id":"q2","type":"true_false","question":"A specific offer is easier for a client to evaluate.","options":["True","False"],"correct_answer":"True","points":10}]', 70.00, 10, NULL, NULL, NULL, NULL, NULL, 20.00, 0, 1, NOW(), NOW()),
(@l2, 'assignment', 'Build a Qualified Prospect List', 'Create a short list of prospective clients and explain why each one is a good fit.', 'intermediate', NULL, NULL, NULL, 'Include at least five prospects, a source for each, and a short fit note.', 'A spreadsheet or document with five qualified prospects.', 'Relevance, evidence of fit, and clear next actions.', 'A strong submission includes realistic prospects, visible sources, and a concise reason for fit.', '2027-01-30 23:59:00', 100.00, 0, 1, NOW(), NOW()),
(@l5, 'quiz', 'Research Interview Basics', 'Review neutral question wording and useful follow-ups.', 'intermediate', '[{"id":"q1","type":"mcq","question":"Which is the most neutral interview question?","options":["How do you currently complete this task?","You like this feature, right?","Would you use our perfect new tool?","Is this easier than before?"],"correct_answer":"How do you currently complete this task?","points":20}]', 70.00, 8, NULL, NULL, NULL, NULL, NULL, 20.00, 1, 1, NOW(), NOW()),
(@l4, 'quiz', 'Proposal Structure Check', 'An unpublished sample assessment for the free proposal course.', 'beginner', '[{"id":"q1","type":"true_false","question":"A proposal should make the next approval step clear.","options":["True","False"],"correct_answer":"True","points":10}]', 60.00, 5, NULL, NULL, NULL, NULL, NULL, 10.00, 0, 0, NOW(), NOW());

INSERT INTO submissions (assessment_id, student_id, answers, content, file_path, grade, feedback, ai_suggested_grade, ai_feedback, status, started_at, submitted_at, graded_at, created_at, updated_at) VALUES
((SELECT id FROM assessments WHERE title = 'Positioning Fundamentals' AND lesson_id = @l1), @layla, '{"q1":"The client and outcome","q2":"True"}', NULL, NULL, 20.00, 'Excellent work. Both answers are correct.', 20.00, 'The student correctly identified the client and outcome as the core of a focused offer.', 'graded', '2026-04-11 09:00:00', '2026-04-11 09:12:00', '2026-04-11 12:00:00', NOW(), NOW()),
((SELECT id FROM assessments WHERE title = 'Positioning Fundamentals' AND lesson_id = @l1), @yazan, '{"q1":"The client and outcome","q2":"True"}', NULL, NULL, NULL, NULL, NULL, NULL, 'submitted', '2026-04-13 11:00:00', '2026-04-13 11:18:00', NULL, NOW(), NOW()),
((SELECT id FROM assessments WHERE title = 'Build a Qualified Prospect List' AND lesson_id = @l2), @hala, NULL, 'Prospect list completed. I selected five small businesses with an active service offering and noted the public source and likely design need for each.', NULL, 88.00, 'Strong fit notes. Add a more specific first step for two prospects.', 86.00, 'The work is complete and well supported. A couple of next actions could be more specific.', 'graded', '2026-04-17 10:00:00', '2026-04-18 16:30:00', '2026-04-20 09:00:00', NOW(), NOW());

INSERT INTO ai_conversations (student_id, lesson_id, title, created_at, updated_at) VALUES
(@layla, @l2, 'Writing a first client message', NOW(), NOW());
SET @conversation = (SELECT id FROM ai_conversations WHERE student_id = @layla AND title = 'Writing a first client message');
INSERT INTO ai_messages (conversation_id, sender, message, created_at) VALUES
(@conversation, 'user', 'How can I make a first message feel specific without writing a long pitch?', NOW()),
(@conversation, 'assistant', 'Start with one relevant observation, connect it to a problem you can help with, and end with a small, easy-to-answer question.', NOW());

-- Extra records make the admin tables paginate and give each workspace fuller examples.
INSERT INTO users (name, email, password, role, avatar, bio, specialization, approval_status, is_active, created_at, updated_at) VALUES
('Rami Khatib', 'demo.teacher.rami@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=53', 'Marketing consultant helping small teams find a clear message and a repeatable growth plan.', 'Digital Marketing', 'approved', 1, '2025-09-04 09:00:00', NOW()),
('Dina Barakat', 'demo.teacher.dina@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=44', 'Content designer and editor focused on accessible, useful digital products.', 'Content Design', 'approved', 1, '2025-10-14 10:30:00', NOW()),
('Basil Shami', 'demo.teacher.basil@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=60', 'Independent developer who teaches practical no-code and web workflows.', 'Web Development', 'pending', 1, '2026-12-03 11:00:00', NOW()),
('Maya Saad', 'demo.teacher.maya@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=49', 'Brand designer helping freelancers turn strong concepts into coherent visual systems.', 'Brand Design', 'approved', 1, '2025-11-23 14:00:00', NOW()),
('Tareq Jaber', 'demo.teacher.tareq@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=57', 'Video editor and storyteller specializing in short-form educational content.', 'Video Editing', 'rejected', 1, '2026-10-26 08:20:00', NOW()),
('Nadine Darwish', 'demo.teacher.nadine@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=45', 'Project manager supporting distributed creative teams and independent consultants.', 'Project Management', 'pending', 1, '2026-12-06 13:15:00', NOW()),
('Fadi Malkawi', 'demo.teacher.fadi@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=59', 'Analytics specialist teaching simple ways to measure useful product and marketing outcomes.', 'Analytics', 'approved', 0, '2025-12-08 15:45:00', NOW()),
('Lina Odeh', 'demo.teacher.lina@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'teacher', 'https://i.pravatar.cc/160?img=48', 'Copywriter and consultant focused on client discovery, positioning, and clear web content.', 'Copywriting', 'pending', 1, '2026-12-08 09:45:00', NOW()),
('Salma Nabulsi', 'demo.student.salma@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=25', NULL, NULL, NULL, 1, '2026-05-01 08:30:00', NOW()),
('Omar Hammad', 'demo.student.omar2@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=18', NULL, NULL, NULL, 1, '2026-05-04 10:30:00', NOW()),
('Jana Khoury', 'demo.student.jana@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=33', NULL, NULL, NULL, 1, '2026-05-09 11:00:00', NOW()),
('Laith Masri', 'demo.student.laith@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=7', NULL, NULL, NULL, 1, '2026-05-12 12:00:00', NOW()),
('Farah Issa', 'demo.student.farah@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=36', NULL, NULL, NULL, 1, '2026-05-17 13:00:00', NOW()),
('Tamer Shuqair', 'demo.student.tamer@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=9', NULL, NULL, NULL, 1, '2026-05-20 14:00:00', NOW()),
('Ruba Haddad', 'demo.student.ruba@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=41', NULL, NULL, NULL, 1, '2026-05-24 15:00:00', NOW()),
('Zain Qudah', 'demo.student.zain@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=6', NULL, NULL, NULL, 1, '2026-05-29 16:00:00', NOW()),
('Reem Alami', 'demo.student.reem@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=38', NULL, NULL, NULL, 1, '2026-06-02 09:15:00', NOW()),
('Hussein Naser', 'demo.student.hussein@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=16', NULL, NULL, NULL, 1, '2026-06-07 10:15:00', NOW()),
('Dalia Bader', 'demo.student.dalia@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=42', NULL, NULL, NULL, 1, '2026-06-11 11:15:00', NOW()),
('Qais Hamdan', 'demo.student.qais@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=4', NULL, NULL, NULL, 1, '2026-06-16 12:15:00', NOW()),
('Nour Shalabi', 'demo.student.nour@lancehub.test', '$2y$12$1nR/oXkouO8T43wyTM0sWezX6liZ6UaSZ93RCFRztf4xdRsRfbr1K', 'student', 'https://i.pravatar.cc/160?img=46', NULL, NULL, NULL, 1, '2026-06-20 13:15:00', NOW());

INSERT INTO courses (teacher_id, title, description, thumbnail, learning_outcomes, level, price, is_published, created_at, updated_at) VALUES
((SELECT id FROM users WHERE email = 'demo.teacher.rami@lancehub.test'), 'LanceHub Lab: Client Onboarding and Kickoff', 'Build a repeatable onboarding flow that gives new freelance projects a confident, organized start.', 'preset:8', 'Prepare a kickoff agenda\nSet shared expectations\nOrganize project files and communication', 'beginner', 24.00, 1, '2026-04-24 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.dina@lancehub.test'), 'LanceHub Lab: Accessible Web Design', 'Use practical accessibility checks to improve the clarity and usability of websites and product screens.', 'preset:9', 'Check contrast and type\nImprove keyboard navigation\nReview common page patterns', 'intermediate', 32.00, 1, '2026-04-25 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.rami@lancehub.test'), 'LanceHub Lab: Freelance Negotiation Skills', 'Prepare for project conversations about scope, timing, and budget with a clear, collaborative approach.', 'preset:10', 'Prepare for a negotiation\nExplain scope tradeoffs\nAgree on clear next steps', 'advanced', 42.00, 1, '2026-04-26 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.dina@lancehub.test'), 'LanceHub Lab: Portfolio Analytics Basics', 'Choose useful portfolio measures and learn what visitor behavior can and cannot tell you.', 'preset:11', 'Set a measurement goal\nRead basic traffic reports\nTurn findings into small improvements', 'beginner', 0.00, 1, '2026-04-27 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.rami@lancehub.test'), 'LanceHub Lab: SEO for Independent Creators', 'Learn the foundations of search-friendly content and apply them to a freelance portfolio.', 'preset:12', 'Research search intent\nOrganize page headings\nWrite useful page titles', 'intermediate', 29.00, 1, '2026-04-28 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.dina@lancehub.test'), 'LanceHub Lab: Brand Voice and Web Copy', 'Define a consistent brand voice and use it to write concise, helpful website content.', 'preset:13', 'Choose voice principles\nWrite a clear home page\nEdit copy for consistency', 'beginner', 19.00, 1, '2026-04-29 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.rami@lancehub.test'), 'LanceHub Lab: Project Planning for Freelancers', 'Plan milestones, manage dependencies, and keep client projects moving with simple tools.', 'preset:14', 'Break work into milestones\nTrack risks and decisions\nShare progress with clients', 'intermediate', 38.00, 1, '2026-04-30 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.dina@lancehub.test'), 'LanceHub Lab: Social Content Design', 'Create a small, reusable social content system for a brand or independent business.', 'preset:15', 'Build a content theme\nCreate reusable layouts\nPrepare assets for publishing', 'beginner', 0.00, 1, '2026-05-01 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.rami@lancehub.test'), 'LanceHub Lab: Video Editing for Short Lessons', 'Edit concise instructional videos with a clear structure, readable captions, and clean audio.', 'preset:16', 'Plan a short edit\nImprove voice audio\nExport accessible video', 'advanced', 55.00, 1, '2026-05-02 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.dina@lancehub.test'), 'LanceHub Lab: Client Feedback and Revisions', 'Set up review rounds that make feedback specific and revisions predictable for everyone.', 'preset:17', 'Request actionable feedback\nGroup and prioritize revisions\nConfirm final approval', 'intermediate', 22.00, 1, '2026-05-03 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.rami@lancehub.test'), 'LanceHub Lab: Email Marketing Foundations', 'Plan an email sequence that is useful to readers and manageable for a small independent business.', 'preset:18', 'Choose an audience goal\nOutline a short sequence\nReview basic engagement measures', 'beginner', 0.00, 1, '2026-05-04 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.dina@lancehub.test'), 'LanceHub Lab: No-Code Landing Pages', 'Design and publish a focused landing page using a repeatable no-code workflow.', 'preset:19', 'Define the page goal\nStructure the content\nCheck mobile and accessibility', 'intermediate', 45.00, 1, '2026-05-05 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.rami@lancehub.test'), 'LanceHub Lab: Pricing Strategy for Consultants', 'Compare pricing approaches and communicate project value with clear assumptions and boundaries.', 'preset:20', 'Estimate project effort\nCompare pricing models\nExplain assumptions and scope', 'advanced', 60.00, 1, '2026-05-06 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.dina@lancehub.test'), 'LanceHub Lab: Creative Brief to Visual Concept', 'Turn a client brief into a focused visual concept and a clear presentation.', 'preset:21', 'Extract the brief essentials\nExplore visual directions\nPresent concept rationale', 'intermediate', 34.00, 1, '2026-05-07 09:00:00', NOW()),
((SELECT id FROM users WHERE email = 'demo.teacher.rami@lancehub.test'), 'LanceHub Lab: Freelance Business Essentials', 'A practical introduction to organizing client work, setting boundaries, and building sustainable habits.', 'preset:22', 'Set a weekly work rhythm\nTrack project commitments\nPlan a sustainable pipeline', 'beginner', 0.00, 1, '2026-05-08 09:00:00', NOW());

-- Four lessons per extra course: three published and one instructor draft.
INSERT INTO lessons (course_id, title, content, video_url, attachments, duration_seconds, position, is_published, created_at, updated_at)
SELECT c.id,
  CASE pos.position WHEN 1 THEN 'Start with the project goal' WHEN 2 THEN 'Build the working plan' WHEN 3 THEN 'Apply the workflow' ELSE 'Review and improve the result' END,
  CONCAT('In this lesson, ', LOWER(c.title), '. Work through the example, note the decisions you make, and adapt the checklist to a real client project.'),
  CASE WHEN pos.position < 4 THEN 'https://www.youtube.com/watch?v=ysz5S6PUM-U' ELSE NULL END,
  CASE WHEN pos.position = 2 THEN '[{"name":"Project worksheet.pdf","url":"https://example.com/demo/project-worksheet.pdf","size":186000}]' ELSE NULL END,
  540 + (pos.position * 120), pos.position, IF(pos.position < 4, 1, 0), NOW(), NOW()
FROM courses c
CROSS JOIN (SELECT 1 AS position UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4) pos
WHERE c.title LIKE 'LanceHub Lab:%';

-- Published quizzes and assignments for every extra course.
INSERT INTO assessments (lesson_id, type, title, description, difficulty, questions, passing_score, time_limit_minutes, requirements, deliverables, evaluation_criteria, model_answer, due_date, max_grade, created_by_ai, is_published, created_at, updated_at)
SELECT l.id, 'quiz', CONCAT(c.title, ' · Knowledge check'), 'Check the main ideas from the course lessons.', c.level,
  '[{"id":"q1","type":"mcq","question":"What is the best first step for this kind of client project?","options":["Clarify the goal and constraints","Start without a plan","Choose tools before understanding the task","Skip client alignment"],"correct_answer":"Clarify the goal and constraints","points":10},{"id":"q2","type":"true_false","question":"A short review helps identify the next useful improvement.","options":["True","False"],"correct_answer":"True","points":10}]',
  70.00, 10, NULL, NULL, NULL, NULL, NULL, 20.00, 0, 1, NOW(), NOW()
FROM courses c JOIN lessons l ON l.course_id = c.id AND l.position = 2
WHERE c.title LIKE 'LanceHub Lab:%';

INSERT INTO assessments (lesson_id, type, title, description, difficulty, questions, passing_score, time_limit_minutes, requirements, deliverables, evaluation_criteria, model_answer, due_date, max_grade, created_by_ai, is_published, created_at, updated_at)
SELECT l.id, 'assignment', CONCAT(c.title, ' · Practical project'), 'Apply the workflow to a short example based on a realistic client brief.', c.level,
  NULL, NULL, NULL, 'Complete the project worksheet, explain your main decisions, and include one improvement you would make after feedback.',
  'A concise project document or prototype with a short rationale.', 'Clarity of goal, quality of decisions, and completeness of the client-ready deliverable.',
  'A strong response explains the goal, shows a clear workflow, and connects the final deliverable to the client need.',
  DATE_ADD(NOW(), INTERVAL 30 DAY), 100.00, 1, 1, NOW(), NOW()
FROM courses c JOIN lessons l ON l.course_id = c.id AND l.position = 3
WHERE c.title LIKE 'LanceHub Lab:%';

-- Payment history includes successful, pending, failed, and refunded examples.
INSERT INTO payments (student_id, course_id, amount, currency, payment_method, transaction_id, status, paid_at, created_at, updated_at)
SELECT s.id, c.id, c.price,
  CASE MOD(c.id, 3) WHEN 0 THEN 'USD' WHEN 1 THEN 'JOD' ELSE 'EUR' END,
  'test_card', CONCAT('DEMO-LAB-', s.id, '-', c.id),
  CASE MOD(s.id + c.id, 13) WHEN 0 THEN 'failed' WHEN 1 THEN 'pending' WHEN 2 THEN 'refunded' ELSE 'succeeded' END,
  CASE WHEN MOD(s.id + c.id, 13) IN (1, 0) THEN NULL ELSE DATE_SUB(NOW(), INTERVAL MOD(s.id + c.id, 120) DAY) END,
  DATE_SUB(NOW(), INTERVAL MOD(s.id + c.id, 150) DAY), NOW()
FROM users s CROSS JOIN courses c
WHERE s.role = 'student' AND s.email LIKE 'demo.student.%@lancehub.test'
  AND c.title LIKE 'LanceHub Lab:%' AND c.price > 0
  AND MOD(s.id + c.id, 3) <> 0;

-- Paid enrollments link only to successful payments; free courses have no payment row.
INSERT INTO enrollments (student_id, course_id, payment_id, status, enrolled_at, completed_at, created_at, updated_at)
SELECT s.id, c.id, p.id,
  IF(MOD(s.id + c.id, 5) = 0, 'completed', 'active'),
  DATE_SUB(NOW(), INTERVAL MOD(s.id + c.id, 120) DAY),
  IF(MOD(s.id + c.id, 5) = 0, DATE_SUB(NOW(), INTERVAL MOD(s.id + c.id, 45) DAY), NULL), NOW(), NOW()
FROM users s CROSS JOIN courses c
LEFT JOIN payments p ON p.student_id = s.id AND p.course_id = c.id AND p.status = 'succeeded'
WHERE s.role = 'student' AND s.email LIKE 'demo.student.%@lancehub.test'
  AND c.title LIKE 'LanceHub Lab:%' AND MOD(s.id + c.id, 3) <> 0
  AND (c.price = 0 OR p.id IS NOT NULL);

INSERT INTO lesson_progress (enrollment_id, lesson_id, watched_seconds, is_completed, completed_at, created_at, updated_at)
SELECT e.id, l.id,
  IF(e.status = 'completed' OR l.position <= MOD(e.id, 4), l.duration_seconds, FLOOR(l.duration_seconds * 0.45)),
  IF(e.status = 'completed' OR l.position <= MOD(e.id, 4), 1, 0),
  IF(e.status = 'completed' OR l.position <= MOD(e.id, 4), DATE_SUB(NOW(), INTERVAL MOD(e.id + l.id, 35) DAY), NULL), NOW(), NOW()
FROM enrollments e JOIN courses c ON c.id = e.course_id JOIN lessons l ON l.course_id = c.id AND l.is_published = 1
WHERE c.title LIKE 'LanceHub Lab:%';

INSERT IGNORE INTO course_reviews (student_id, course_id, rating, comment, created_at, updated_at)
SELECT e.student_id, e.course_id, 3 + MOD(e.student_id + e.course_id, 3),
  CASE MOD(e.student_id + e.course_id, 4)
    WHEN 0 THEN 'Clear examples and a useful project checklist.'
    WHEN 1 THEN 'I could apply the workflow to a current client project.'
    WHEN 2 THEN 'Well organized lessons with practical takeaways.'
    ELSE 'A helpful course with a clear step-by-step approach.'
  END,
  DATE_SUB(NOW(), INTERVAL MOD(e.student_id + e.course_id, 60) DAY), NOW()
FROM enrollments e JOIN courses c ON c.id = e.course_id
WHERE c.title LIKE 'LanceHub Lab:%' AND (e.status = 'completed' OR MOD(e.student_id + e.course_id, 3) = 0);

INSERT IGNORE INTO instructor_reviews (student_id, teacher_id, rating, comment, created_at, updated_at)
SELECT s.id, t.id, 3 + MOD(s.id + t.id, 3),
  CASE MOD(s.id + t.id, 3)
    WHEN 0 THEN 'The instructor explains the ideas clearly and gives practical examples.'
    WHEN 1 THEN 'Supportive teaching with helpful real-world context.'
    ELSE 'I appreciated the organized lessons and direct advice.'
  END,
  DATE_SUB(NOW(), INTERVAL MOD(s.id + t.id, 90) DAY), NOW()
FROM users s CROSS JOIN users t
WHERE s.role = 'student' AND s.email LIKE 'demo.student.%@lancehub.test'
  AND t.email IN ('demo.teacher.samer@lancehub.test', 'demo.teacher.rania@lancehub.test')
  AND MOD(s.id + t.id, 2) = 0;

INSERT INTO submissions (assessment_id, student_id, answers, content, file_path, grade, feedback, ai_suggested_grade, ai_feedback, status, started_at, submitted_at, graded_at, created_at, updated_at)
SELECT a.id, e.student_id,
  IF(a.type = 'quiz', '{"q1":"Clarify the goal and constraints","q2":"True"}', NULL),
  IF(a.type = 'assignment', CONCAT('I applied the project workflow to ', c.title, '. I clarified the goal, prepared a short plan, and noted the next improvement after review.'), NULL),
  NULL,
  IF(MOD(e.student_id + a.id, 4) IN (0, 1), 76 + MOD(e.student_id + a.id, 20), NULL),
  IF(MOD(e.student_id + a.id, 4) IN (0, 1), 'Good application of the brief. Add one more detail to explain the decision.', NULL),
  IF(MOD(e.student_id + a.id, 4) IN (0, 1), 78 + MOD(e.student_id + a.id, 18), NULL),
  IF(MOD(e.student_id + a.id, 4) IN (0, 1), 'The response follows the task and gives a useful rationale.', NULL),
  CASE MOD(e.student_id + a.id, 4) WHEN 0 THEN 'graded' WHEN 1 THEN 'returned' WHEN 2 THEN 'submitted' ELSE 'in_progress' END,
  DATE_SUB(NOW(), INTERVAL MOD(e.student_id + a.id, 45) DAY),
  IF(MOD(e.student_id + a.id, 4) = 3, NULL, DATE_SUB(NOW(), INTERVAL MOD(e.student_id + a.id, 35) DAY)),
  IF(MOD(e.student_id + a.id, 4) IN (0, 1), DATE_SUB(NOW(), INTERVAL MOD(e.student_id + a.id, 20) DAY), NULL), NOW(), NOW()
FROM enrollments e JOIN courses c ON c.id = e.course_id
JOIN lessons l ON l.course_id = c.id AND l.position IN (2, 3)
JOIN assessments a ON a.lesson_id = l.id
WHERE c.title LIKE 'LanceHub Lab:%' AND MOD(e.student_id + a.id, 2) = 0;

INSERT INTO ai_conversations (student_id, lesson_id, title, created_at, updated_at)
SELECT s.id, l.id, CONCAT('Demo practice chat: ', c.title), DATE_SUB(NOW(), INTERVAL MOD(s.id + c.id, 20) DAY), NOW()
FROM users s JOIN courses c ON c.title LIKE 'LanceHub Lab:%'
JOIN lessons l ON l.course_id = c.id AND l.position = 1
WHERE s.role = 'student' AND s.email LIKE 'demo.student.%@lancehub.test' AND MOD(s.id + c.id, 11) = 0;

INSERT INTO ai_messages (conversation_id, sender, message, created_at)
SELECT id, 'user', 'Can you help me turn the lesson ideas into a simple client-ready checklist?', created_at FROM ai_conversations WHERE title LIKE 'Demo practice chat:%'
UNION ALL
SELECT id, 'assistant', 'Start with the project goal, list the decisions you need to make, and finish with a short review step you can share with the client.', created_at FROM ai_conversations WHERE title LIKE 'Demo practice chat:%';

-- Test accounts (all use DemoPass123!):
-- Admin:      demo.admin@lancehub.test
-- Approved:   demo.teacher.samer@lancehub.test / demo.teacher.rania@lancehub.test
-- Pending:    demo.teacher.omar@lancehub.test
-- Rejected:   demo.teacher.noor@lancehub.test
-- Inactive:   demo.teacher.kareem@lancehub.test
-- More instructors: demo.teacher.rami@lancehub.test, demo.teacher.dina@lancehub.test,
--   demo.teacher.basil@lancehub.test, demo.teacher.maya@lancehub.test,
--   demo.teacher.tareq@lancehub.test, demo.teacher.nadine@lancehub.test,
--   demo.teacher.fadi@lancehub.test, demo.teacher.lina@lancehub.test
-- Students:   demo.student.layla@lancehub.test, demo.student.yazan@lancehub.test,
--             demo.student.hala@lancehub.test, demo.student.adam@lancehub.test,
--             demo.student.mira@lancehub.test, demo.student.zaid@lancehub.test,
--   plus demo.student.salma@lancehub.test and the other demo.student.* accounts.

SELECT role, COALESCE(approval_status, 'n/a') AS application_status, is_active, COUNT(*) AS accounts
FROM users
WHERE email LIKE 'demo.%@lancehub.test'
GROUP BY role, approval_status, is_active
ORDER BY role, application_status;

SELECT COUNT(*) AS demo_courses FROM courses
WHERE teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test');
SELECT COUNT(*) AS demo_enrollments FROM enrollments
WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test');
SELECT status, COUNT(*) AS payments FROM payments
WHERE transaction_id LIKE 'DEMO-%'
GROUP BY status;

SELECT COUNT(*) AS demo_lessons FROM lessons
WHERE course_id IN (SELECT id FROM courses WHERE teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test'));
SELECT COUNT(*) AS demo_assessments FROM assessments
WHERE lesson_id IN (SELECT id FROM lessons WHERE course_id IN (SELECT id FROM courses WHERE teacher_id IN (SELECT id FROM users WHERE email LIKE 'demo.teacher.%@lancehub.test')));
SELECT COUNT(*) AS demo_submissions FROM submissions
WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test');
SELECT COUNT(*) AS demo_course_reviews FROM course_reviews
WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test');
SELECT COUNT(*) AS demo_instructor_reviews FROM instructor_reviews
WHERE student_id IN (SELECT id FROM users WHERE email LIKE 'demo.student.%@lancehub.test');

COMMIT;
