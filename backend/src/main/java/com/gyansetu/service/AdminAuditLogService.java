package com.gyansetu.service;

import com.gyansetu.dto.AdminAuditLogResponseDTO;
import com.gyansetu.entity.AdminAuditLog;
import com.gyansetu.entity.User;
import com.gyansetu.repository.AdminAuditLogRepository;
import com.gyansetu.repository.UserRepository;
import com.gyansetu.security.CustomUserDetails;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
public class AdminAuditLogService {

    private final AdminAuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AdminAuditLogService(
            AdminAuditLogRepository auditLogRepository,
            UserRepository userRepository
    ) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public void record(
            CustomUserDetails adminDetails,
            String action,
            String targetType,
            Long targetId,
            String details
    ) {
        if (adminDetails == null || adminDetails.getId() == null) {
            return;
        }
        try {
            User admin = userRepository.findById(adminDetails.getId()).orElse(null);
            if (admin == null) {
                return;
            }
            auditLogRepository.save(AdminAuditLog.builder()
                    .admin(admin)
                    .action(action)
                    .targetType(targetType)
                    .targetId(targetId != null ? targetId : 0L)
                    .details(details)
                    .build());
        } catch (Exception ex) {
            log.warn("Failed to record admin audit log action={}: {}", action, ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public List<AdminAuditLogResponseDTO> getRecentLogs() {
        return auditLogRepository.findTop200ByOrderByCreatedAtDesc().stream()
                .map(AdminAuditLogResponseDTO::fromEntity)
                .toList();
    }
}
