package com.gyansetu.dto;

import com.gyansetu.entity.AdminAuditLog;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminAuditLogResponseDTO {

    private Long id;
    private Long adminId;
    private String adminName;
    private String adminEmail;
    private String action;
    private String targetType;
    private Long targetId;
    private String details;
    private Instant createdAt;

    public static AdminAuditLogResponseDTO fromEntity(AdminAuditLog log) {
        if (log == null) {
            return null;
        }
        return AdminAuditLogResponseDTO.builder()
                .id(log.getId())
                .adminId(log.getAdmin() != null ? log.getAdmin().getId() : null)
                .adminName(log.getAdmin() != null ? log.getAdmin().getFullName() : null)
                .adminEmail(log.getAdmin() != null ? log.getAdmin().getEmail() : null)
                .action(log.getAction())
                .targetType(log.getTargetType())
                .targetId(log.getTargetId())
                .details(log.getDetails())
                .createdAt(log.getCreatedAt())
                .build();
    }
}
