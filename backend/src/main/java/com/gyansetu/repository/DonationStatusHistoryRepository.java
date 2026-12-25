package com.gyansetu.repository;

import com.gyansetu.entity.DonationStatusHistory;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DonationStatusHistoryRepository extends JpaRepository<DonationStatusHistory, Long> {

    @EntityGraph(attributePaths = {"changedBy"})
    List<DonationStatusHistory> findByDonationRequestIdOrderByChangedAtAsc(Long requestId);

    @EntityGraph(attributePaths = {"changedBy"})
    List<DonationStatusHistory> findByBookIdOrderByChangedAtAsc(Long bookId);
}
