package com.gyansetu.repository;

import com.gyansetu.entity.Book;
import com.gyansetu.entity.BookStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface BookRepository extends JpaRepository<Book, Long> {

    @Override
    @EntityGraph(attributePaths = {"donor", "category"})
    Optional<Book> findById(Long id);

    /**
     * Acquires a pessimistic write lock (SELECT ... FOR UPDATE) on the book row
     * during critical concurrent transitions such as accepting a donation request.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Book b JOIN FETCH b.donor JOIN FETCH b.category WHERE b.id = :id")
    Optional<Book> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = {"donor", "category"})
    List<Book> findByDonorIdOrderByCreatedAtDesc(Long donorId);

    @EntityGraph(attributePaths = {"donor", "category"})
    List<Book> findByStatusInOrderByCreatedAtDesc(List<BookStatus> statuses);

    @EntityGraph(attributePaths = {"donor", "category"})
    @Query("""
            SELECT b FROM Book b
            WHERE b.status IN :statuses
              AND (:categoryId IS NULL OR b.category.id = :categoryId)
              AND (:city IS NULL OR LOWER(b.pickupCity) LIKE LOWER(CONCAT('%', :city, '%')))
              AND (:search IS NULL
                   OR LOWER(b.title) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(b.author, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            ORDER BY b.createdAt DESC
            """)
    List<Book> searchBrowseableBooks(
            @Param("statuses") List<BookStatus> statuses,
            @Param("categoryId") Long categoryId,
            @Param("city") String city,
            @Param("search") String search
    );

    @EntityGraph(attributePaths = {"donor", "category"})
    List<Book> findAllByOrderByCreatedAtDesc();

    long countByStatusIn(List<BookStatus> statuses);
}
