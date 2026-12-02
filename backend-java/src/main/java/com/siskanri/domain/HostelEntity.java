package com.siskanri.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "hostels")
public class HostelEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "campus_id", nullable = false)
    private Long campusId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campus_id", insertable = false, updatable = false)
    private CampusEntity campus;

    @Column(nullable = false, unique = true, length = 32)
    private String code;

    @Column(nullable = false, length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 16)
    private Gender gender;

    @OneToMany(mappedBy = "hostelId", fetch = FetchType.LAZY)
    private List<BlockEntity> blocks = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public Long getCampusId() { return campusId; }
    public CampusEntity getCampus() { return campus; }
    public String getCode() { return code; }
    public String getName() { return name; }
    public Gender getGender() { return gender; }
    public List<BlockEntity> getBlocks() { return blocks; }
}
