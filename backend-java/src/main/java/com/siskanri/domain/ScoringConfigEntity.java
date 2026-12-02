package com.siskanri.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "scoring_configs")
public class ScoringConfigEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hostel_id", unique = true)
    private Long hostelId;

    @Column(name = "age_multiplier_per_hour", nullable = false)
    private Double ageMultiplierPerHour = 0.25;

    @Column(name = "duplicate_similarity_threshold", nullable = false)
    private Double duplicateSimilarityThreshold = 0.35;

    @Column(name = "updated_by_id")
    private Long updatedById;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public Long getId() { return id; }
    public Long getHostelId() { return hostelId; }
    public void setHostelId(Long hostelId) { this.hostelId = hostelId; }
    public Double getAgeMultiplierPerHour() { return ageMultiplierPerHour; }
    public void setAgeMultiplierPerHour(Double v) { this.ageMultiplierPerHour = v; }
    public Double getDuplicateSimilarityThreshold() { return duplicateSimilarityThreshold; }
    public void setDuplicateSimilarityThreshold(Double v) { this.duplicateSimilarityThreshold = v; }
    public Long getUpdatedById() { return updatedById; }
    public void setUpdatedById(Long updatedById) { this.updatedById = updatedById; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
