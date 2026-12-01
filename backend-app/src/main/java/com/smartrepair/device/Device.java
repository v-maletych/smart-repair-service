package com.smartrepair.device;

import com.smartrepair.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "devices")
@Getter
@Setter
@NoArgsConstructor
public class Device {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "client_id")
    private User client;

    @Enumerated(EnumType.STRING)
    @Column(name = "device_type", nullable = false)
    private DeviceType deviceType;

    @Column(nullable = false)
    private String brand;

    @Column(nullable = false)
    private String model;

    @Column(name = "serial_number")
    private String serialNumber;

    @Column(name = "qr_token", nullable = false, unique = true)
    private UUID qrToken = UUID.randomUUID();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public String displayName() {
        return brand + " " + model;
    }
}
