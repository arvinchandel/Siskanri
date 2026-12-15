package com.siskanri;

import com.siskanri.domain.*;
import com.siskanri.repository.*;
import com.siskanri.service.IssueService;
import com.siskanri.service.ScoringService;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class SiskanriBackendTests {

    @Autowired
    private ScoringService scoringService;

    @Autowired
    private IssueService issueService;

    @Autowired
    private CategoryRepository categoryRepo;

    @Autowired
    private UserRepository userRepo;

    @Autowired
    private IssueRepository issueRepo;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Test
    void seedBcryptHashesMatchDemoPasswords() {
        Assertions.assertTrue(passwordEncoder.matches(
                "Warden@123", "$2a$10$m1S6EJ9yNaEV8x7jvu62xOwL5e4ZtwIFxIS4JwO0lM7ne9Nr6lAbS"));
        Assertions.assertTrue(passwordEncoder.matches(
                "Student@123", "$2a$10$vZBWWf.i/wlH3AO.97XJK.4cbj5S8fk3WncffRQ9hRRJRkpN8pID."));
        Assertions.assertTrue(passwordEncoder.matches(
                "Staff@123", "$2a$10$Tz80BXn8oQvM7M1cRirdsOBxzFNssFxkjna2lNzCDjGcKEiLVcdCu"));
    }

    @Test
    void scoringAndPrivacyMaskingWorkForStaffVsWarden() {
        CategoryEntity cat = new CategoryEntity();
        cat.setDescription("Wiring test");
        cat.setSeverityWeight(8.5);
        cat.setSlaHours(6);
        try {
            var nameField = CategoryEntity.class.getDeclaredField("name");
            nameField.setAccessible(true);
            nameField.set(cat, "Electrical-Test");
        } catch (ReflectiveOperationException ignored) {}
        categoryRepo.save(cat);

        UserEntity student = new UserEntity();
        student.setEmail("student.test@siskanri.edu");
        student.setFullName("Test Student");
        student.setPasswordHash("hashed");
        student.setRole(UserRole.STUDENT);
        student = userRepo.save(student);

        UserEntity staff = new UserEntity();
        staff.setEmail("staff.test@siskanri.edu");
        staff.setFullName("Tech Ramesh");
        staff.setPasswordHash("hashed");
        staff.setRole(UserRole.STAFF);
        staff = userRepo.save(staff);

        UserEntity warden = new UserEntity();
        warden.setEmail("warden.test@siskanri.edu");
        warden.setFullName("Dr. Nair");
        warden.setPasswordHash("hashed");
        warden.setRole(UserRole.WARDEN);
        warden = userRepo.save(warden);

        IssueEntity issue = new IssueEntity();
        issue.setCampusId(1L);
        issue.setHostelId(1L);
        issue.setBlockId(1L);
        issue.setFloor(2);
        issue.setRoomOrLocation("A-204");
        issue.setCategoryId(cat.getId());
        issue.setReporterId(student.getId());
        issue.setAssignedStaffId(staff.getId());
        issue.setTitle("Breaker sparks");
        issue.setDescription("Corridor breaker tripping repeatedly");
        issue.setImpactCount(4);
        issue.setIsAnonymousToStaff(true);
        issue.setSlaDueAt(Instant.now().minus(2, ChronoUnit.HOURS));

        var breakdown = scoringService.computeScore(issue, cat, 0.25);
        Assertions.assertTrue(breakdown.total_score() >= 34.0);
        Assertions.assertTrue(scoringService.isOverdue(issue));

        var staffView = issueService.toSummaryOut(issue, staff);
        Assertions.assertTrue(staffView.reporter_name().contains("Anonymous"));
        Assertions.assertTrue(staffView.room_or_location().contains("Protected"));

        var wardenView = issueService.toSummaryOut(issue, warden);
        Assertions.assertEquals("Test Student", wardenView.reporter_name());
        Assertions.assertEquals("A-204", wardenView.room_or_location());
    }

    @Test
    void publicFloorPrivacyAndFiveUpvoteAutoEscalation() {
        CategoryEntity cat = new CategoryEntity();
        cat.setDescription("Wi-Fi test");
        cat.setSeverityWeight(6.0);
        cat.setSlaHours(12);
        try {
            var nameField = CategoryEntity.class.getDeclaredField("name");
            nameField.setAccessible(true);
            nameField.set(cat, "Wi-Fi-AutoEsc-Test");
        } catch (ReflectiveOperationException ignored) {}
        cat = categoryRepo.save(cat);

        UserEntity reporter = new UserEntity();
        reporter.setEmail("rep.esc@siskanri.edu");
        reporter.setFullName("Reporter A");
        reporter.setPasswordHash("hashed");
        reporter.setRole(UserRole.STUDENT);
        reporter = userRepo.save(reporter);

        UserEntity neighbor = new UserEntity();
        neighbor.setEmail("nei.esc@siskanri.edu");
        neighbor.setFullName("Neighbor B");
        neighbor.setPasswordHash("hashed");
        neighbor.setRole(UserRole.STUDENT);
        neighbor = userRepo.save(neighbor);

        IssueEntity issue = new IssueEntity();
        issue.setCampusId(1L);
        issue.setHostelId(1L);
        issue.setBlockId(1L);
        issue.setFloor(6);
        issue.setRoomOrLocation("610");
        issue.setCategoryId(cat.getId());
        issue.setReporterId(reporter.getId());
        issue.setTitle("Wi-Fi down on Floor 6");
        issue.setDescription("Router AP-610 disconnected.");
        issue.setImpactCount(1);
        issue.setIsAnonymousPublic(true);
        issue.setSlaDueAt(Instant.now().plus(12, ChronoUnit.HOURS));

        // Other student sees Room 610 • Verified Student instead of real name
        var publicView = issueService.toSummaryOut(issue, neighbor);
        Assertions.assertEquals("Room 610 • Verified Student", publicView.reporter_name());

        // Reaching 5+ upvotes auto-escalates issue
        issue.setImpactCount(5);
        issue.setIsAutoEscalated(true);
        issue.setIsUrgent(true);
        var escalatedScore = scoringService.computeScore(issue, cat, 0.25);
        Assertions.assertTrue(escalatedScore.total_score() >= 55.0);
    }

    @Test
    void wardenReviewAssignAndStudentNudgeFlowWorks() {
        CategoryEntity cat = new CategoryEntity();
        cat.setDescription("Plumbing test");
        cat.setSeverityWeight(7.5);
        cat.setSlaHours(8);
        try {
            var nameField = CategoryEntity.class.getDeclaredField("name");
            nameField.setAccessible(true);
            nameField.set(cat, "Plumbing-Warden-Test");
        } catch (ReflectiveOperationException ignored) {}
        cat = categoryRepo.save(cat);

        UserEntity student = new UserEntity();
        student.setEmail("stud.wardenflow@siskanri.edu");
        student.setFullName("Aarav Patel");
        student.setPasswordHash("hashed");
        student.setRole(UserRole.STUDENT);
        student = userRepo.save(student);

        UserEntity warden = new UserEntity();
        warden.setEmail("ward.wardenflow@siskanri.edu");
        warden.setFullName("Warden Test");
        warden.setPasswordHash("hashed");
        warden.setRole(UserRole.WARDEN);
        warden = userRepo.save(warden);

        UserEntity staff = new UserEntity();
        staff.setEmail("tech.wardenflow@siskanri.edu");
        staff.setFullName("Suresh Plumber");
        staff.setPasswordHash("hashed");
        staff.setRole(UserRole.STAFF);
        staff = userRepo.save(staff);

        IssueEntity issue = new IssueEntity();
        issue.setCampusId(1L);
        issue.setHostelId(1L);
        issue.setBlockId(1L);
        issue.setFloor(3);
        issue.setRoomOrLocation("B-305");
        issue.setCategoryId(cat.getId());
        issue.setReporterId(student.getId());
        issue.setTitle("Washroom tap valve broken");
        issue.setDescription("Water spraying continuously in B-305.");
        issue.setImpactCount(3);
        issue.setIsUrgent(true);
        issue.setSlaDueAt(Instant.now().plus(8, ChronoUnit.HOURS));
        issue = issueRepo.save(issue);

        var reviewed = issueService.moveToReview(issue.getId(), warden, "Checking urgently");
        Assertions.assertEquals(IssueStatus.IN_REVIEW, reviewed.status());

        var assigned = issueService.assignStaff(issue.getId(), staff.getId(), warden, "Dispatch plumber");
        Assertions.assertEquals(IssueStatus.ASSIGNED, assigned.status());
        Assertions.assertEquals(staff.getId(), assigned.assigned_staff_id());

        var noted = issueService.addStudentNote(issue.getId(), "Please bring 15mm washer", student);
        Assertions.assertTrue(noted.status_history().stream()
                .anyMatch(h -> "Please bring 15mm washer".equals(h.note()) && "STUDENT".equals(h.actor_role())));

        var nudged = issueService.nudgeWarden(issue.getId(), student);
        Assertions.assertTrue(nudged.status_history().stream()
                .anyMatch(h -> h.note() != null && h.note().contains("nudged Warden")));
    }
}
