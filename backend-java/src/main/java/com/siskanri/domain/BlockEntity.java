package com.siskanri.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "blocks")
public class BlockEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hostel_id", nullable = false)
    private Long hostelId;

    @Column(nullable = false, length = 64)
    private String name;

    @Column(name = "total_floors", nullable = false)
    private Integer totalFloors = 4;

    public Long getId() { return id; }
    public Long getHostelId() { return hostelId; }
    public String getName() { return name; }
    public Integer getTotalFloors() { return totalFloors; }
}
