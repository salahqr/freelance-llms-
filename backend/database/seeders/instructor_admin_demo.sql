-- LanceHub instructor admin demo data (MariaDB/MySQL; safe to run repeatedly).
-- Select the same database configured by Laravel's DB_DATABASE before running.
-- Demo password for these accounts is: password

START TRANSACTION;

SET @demo_password = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

INSERT INTO users (name, email, password, role, avatar, bio, specialization, approval_status, is_active, created_at, updated_at) VALUES
('Maya Pending', 'demo.pending@lancehub.test', @demo_password, 'teacher', 'preset:2', 'I teach practical web development for new learners.', 'Frontend Development', 'pending', 1, NOW(), NOW()),
('Omar Approved', 'demo.approved@lancehub.test', @demo_password, 'teacher', 'preset:4', 'Full stack instructor with a focus on building real projects.', 'Web Development', 'approved', 1, NOW(), NOW()),
('Lina Rejected', 'demo.rejected@lancehub.test', @demo_password, 'teacher', 'preset:6', 'Application used to verify rejected request status.', 'Data Science', 'rejected', 1, NOW(), NOW()),
('Samir Inactive', 'demo.inactive@lancehub.test', @demo_password, 'teacher', 'preset:3', 'Approved instructor with an inactive account.', 'UI Design', 'approved', 0, NOW(), NOW()),
('Sara Student', 'demo.sara@lancehub.test', @demo_password, 'student', 'preset:1', NULL, NULL, NULL, 1, NOW(), NOW()),
('Ali Student', 'demo.ali@lancehub.test', @demo_password, 'student', 'preset:5', NULL, NULL, NULL, 1, NOW(), NOW()),
('Noor Student', 'demo.noor@lancehub.test', @demo_password, 'student', 'preset:7', NULL, NULL, NULL, 1, NOW(), NOW())
ON DUPLICATE KEY UPDATE
    name = VALUES(name), password = VALUES(password), role = VALUES(role), avatar = VALUES(avatar),
    bio = VALUES(bio), specialization = VALUES(specialization), approval_status = VALUES(approval_status),
    is_active = VALUES(is_active), updated_at = NOW();

SET @teacher_approved = (SELECT id FROM users WHERE email = 'demo.approved@lancehub.test' AND role = 'teacher');
SET @student_sara = (SELECT id FROM users WHERE email = 'demo.sara@lancehub.test' AND role = 'student');
SET @student_ali = (SELECT id FROM users WHERE email = 'demo.ali@lancehub.test' AND role = 'student');
SET @student_noor = (SELECT id FROM users WHERE email = 'demo.noor@lancehub.test' AND role = 'student');

INSERT INTO courses (teacher_id, title, description, level, price, is_published, created_at, updated_at)
SELECT @teacher_approved, 'Demo: Web Development Foundations', 'Published course with enrollments, ratings, and successful sales.', 'beginner', 80.00, 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM courses WHERE teacher_id = @teacher_approved AND title = 'Demo: Web Development Foundations');

INSERT INTO courses (teacher_id, title, description, level, price, is_published, created_at, updated_at)
SELECT @teacher_approved, 'Demo: Build a Portfolio Website', 'Published course with a second enrollment for the same student.', 'intermediate', 120.00, 1, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM courses WHERE teacher_id = @teacher_approved AND title = 'Demo: Build a Portfolio Website');

INSERT INTO courses (teacher_id, title, description, level, price, is_published, created_at, updated_at)
SELECT @teacher_approved, 'Demo: Advanced JavaScript Workshop', 'Draft course used to verify published and draft counts.', 'advanced', 45.00, 0, NOW(), NOW()
WHERE NOT EXISTS (SELECT 1 FROM courses WHERE teacher_id = @teacher_approved AND title = 'Demo: Advanced JavaScript Workshop');

SET @course_foundations = (SELECT id FROM courses WHERE teacher_id = @teacher_approved AND title = 'Demo: Web Development Foundations' LIMIT 1);
SET @course_portfolio = (SELECT id FROM courses WHERE teacher_id = @teacher_approved AND title = 'Demo: Build a Portfolio Website' LIMIT 1);
SET @course_workshop = (SELECT id FROM courses WHERE teacher_id = @teacher_approved AND title = 'Demo: Advanced JavaScript Workshop' LIMIT 1);

INSERT INTO payments (student_id, course_id, amount, currency, transaction_id, status, paid_at, created_at, updated_at) VALUES
(@student_sara, @course_foundations, 80.00, 'JOD', 'DEMO-INSTRUCTOR-SALE-001', 'succeeded', NOW(), NOW(), NOW()),
(@student_sara, @course_portfolio, 120.00, 'JOD', 'DEMO-INSTRUCTOR-SALE-002', 'succeeded', NOW(), NOW(), NOW()),
(@student_ali, @course_foundations, 25.00, 'USD', 'DEMO-INSTRUCTOR-SALE-003', 'succeeded', NOW(), NOW(), NOW()),
(@student_noor, @course_workshop, 45.00, 'JOD', 'DEMO-INSTRUCTOR-SALE-004', 'refunded', NULL, NOW(), NOW())
ON DUPLICATE KEY UPDATE amount = VALUES(amount), currency = VALUES(currency), status = VALUES(status), paid_at = VALUES(paid_at), updated_at = NOW();

SET @payment_sara_foundations = (SELECT id FROM payments WHERE transaction_id = 'DEMO-INSTRUCTOR-SALE-001');
SET @payment_sara_portfolio = (SELECT id FROM payments WHERE transaction_id = 'DEMO-INSTRUCTOR-SALE-002');
SET @payment_ali_foundations = (SELECT id FROM payments WHERE transaction_id = 'DEMO-INSTRUCTOR-SALE-003');
SET @payment_noor_workshop = (SELECT id FROM payments WHERE transaction_id = 'DEMO-INSTRUCTOR-SALE-004');

INSERT INTO enrollments (student_id, course_id, payment_id, status, enrolled_at, completed_at, created_at, updated_at) VALUES
(@student_sara, @course_foundations, @payment_sara_foundations, 'completed', NOW(), NOW(), NOW(), NOW()),
(@student_sara, @course_portfolio, @payment_sara_portfolio, 'active', NOW(), NULL, NOW(), NOW()),
(@student_ali, @course_foundations, @payment_ali_foundations, 'active', NOW(), NULL, NOW(), NOW()),
(@student_noor, @course_workshop, @payment_noor_workshop, 'cancelled', NOW(), NULL, NOW(), NOW())
ON DUPLICATE KEY UPDATE payment_id = VALUES(payment_id), status = VALUES(status), completed_at = VALUES(completed_at), updated_at = NOW();

INSERT INTO instructor_reviews (student_id, teacher_id, rating, comment, created_at, updated_at) VALUES
(@student_sara, @teacher_approved, 5, 'Clear explanations and useful projects.', NOW(), NOW()),
(@student_ali, @teacher_approved, 4, 'A practical course with a good pace.', NOW(), NOW())
ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment), updated_at = NOW();

COMMIT;

-- Quick verification: should show 4 instructors, 1 pending, 2 approved, 1 rejected,
-- and the approved demo instructor should have 2 unique students across 3 enrollments.
SELECT id, name, email, approval_status, is_active
FROM users
WHERE email LIKE 'demo.%@lancehub.test'
ORDER BY role, name;

SELECT u.email, COUNT(DISTINCT c.id) AS courses_count,
       COUNT(DISTINCT e.student_id) AS unique_students,
       COUNT(DISTINCT e.id) AS enrollment_count,
       ROUND(AVG(ir.rating), 1) AS instructor_rating
FROM users u
LEFT JOIN courses c ON c.teacher_id = u.id
LEFT JOIN enrollments e ON e.course_id = c.id
LEFT JOIN instructor_reviews ir ON ir.teacher_id = u.id
WHERE u.email = 'demo.approved@lancehub.test'
GROUP BY u.id, u.email;
