package com.siskanri.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "issues")
public class IssueEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "campus_id", nullable = false)
    private Long campusId;

    @Column(name = "hostel_id", nullable = false)
    private Long hostelId;

    @Column(name = "block_id", nullable = false)
    private Long blockId;

    @Column(nullable = false)
    private Integer floor = 1;

    @Column(name = "room_or_location", nullable = false, length = 120)
    private String roomOrLocation;

    @Column(name = "category_id", nullable = false)
    private Long categoryId;

    @Column(name = "reporter_id", nullable = false)
    private Long reporterId;

    @Column(name = "assigned_staff_id")
    private Long assignedStaffId;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private IssueStatus status = IssueStatus.OPEN;

    @Column(name = "impact_count", nullable = false)
    private Integer impactCount = 1;

    @Column(name = "cached_score", nullable = false)
    private Double cachedScore = 1.0;

    @Column(name = "reopen_count", nullable = false)
    private Integer reopenCount = 0;

    @Column(name = "is_anonymous_to_staff", nullable = false)
    private Boolean isAnonymousToStaff = false;

    @Column(name = "is_urgent", nullable = false)
    private Boolean isUrgent = false;

    @Column(name = "is_anonymous_public", nullable = false)
    private Boolean isAnonymousPublic = false;

    @Column(name = "is_auto_escalated", nullable = false)
    private Boolean isAutoEscalated = false;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(name = "sla_due_at", nullable = false)
    private Instant slaDueAt;

    @Column(name = "is_sla_escalated", nullable = false)
    private Boolean isSlaEscalated = false;

    @Column(name = "merged_into_id")
    private Long mergedIntoId;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Column(name = "assigned_at")
    private Instant assignedAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    public Long getId() { return id; }
    public Long getCampusId() { return campusId; }
    public void setCampusId(Long campusId) { this.campusId = campusId; }
    public Long getHostelId() { return hostelId; }
    public void setHostelId(Long hostelId) { this.hostelId = hostelId; }
    public Long getBlockId() { return blockId; }
    public void setBlockId(Long blockId) { this.blockId = blockId; }
    public Integer getFloor() { return floor; }
    public void setFloor(Integer floor) { this.floor = floor; }
    public String getRoomOrLocation() { return roomOrLocation; }
    public void setRoomOrLocation(String roomOrLocation) { this.roomOrLocation = roomOrLocation; }
    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
    public Long getReporterId() { return reporterId; }
    public void setReporterId(Long reporterId) { this.reporterId = reporterId; }
    public Long getAssignedStaffId() { return assignedStaffId; }
    public void setAssignedStaffId(Long assignedStaffId) { this.assignedStaffId = assignedStaffId; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public IssueStatus getStatus() { return status; }
    public void setStatus(IssueStatus status) { this.status = status; }
    public Integer getImpactCount() { return impactCount; }
    public void setImpactCount(Integer impactCount) { this.impactCount = impactCount; }
    public Double getCachedScore() { return cachedScore; }
    public void setCachedScore(Double cachedScore) { this.cachedScore = cachedScore; }
    public Integer getReopenCount() { return reopenCount; }
    public void setReopenCount(Integer reopenCount) { this.reopenCount = reopenCount; }
    public Boolean getIsAnonymousToStaff() { return isAnonymousToStaff; }
    public void setIsAnonymousToStaff(Boolean anonymousToStaff) { isAnonymousToStaff = anonymousToStaff; }
    public Boolean getIsUrgent() { return isUrgent; }
    public void setIsUrgent(Boolean urgent) { isUrgent = urgent; }
    public Boolean getIsAnonymousPublic() { return isAnonymousPublic; }
    public void setIsAnonymousPublic(Boolean anonymousPublic) { isAnonymousPublic = anonymousPublic; }
    public Boolean getIsAutoEscalated() { return isAutoEscalated; }
    public void setIsAutoEscalated(Boolean autoEscalated) { isAutoEscalated = autoEscalated; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public Instant getSlaDueAt() { return slaDueAt; }
    public void setSlaDueAt(Instant slaDueAt) { this.slaDueAt = slaDueAt; }
    public Boolean getIsSlaEscalated() { return isSlaEscalated; }
    public void setIsSlaEscalated(Boolean slaEscalated) { isSlaEscalated = slaEscalated; }
    public Long getMergedIntoId() { return mergedIntoId; }
    public void setMergedIntoId(Long mergedIntoId) { this.mergedIntoId = mergedIntoId; }
    public Long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    public Instant getAssignedAt() { return assignedAt; }
    public void setAssignedAt(Instant assignedAt) { this.assignedAt = assignedAt; }
    public Instant getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(Instant resolvedAt) { this.resolvedAt = resolvedAt; }
}
