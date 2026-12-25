package com.gyansetu.repository;

import com.gyansetu.entity.BookImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookImageRepository extends JpaRepository<BookImage, Long> {

    List<BookImage> findByBookIdOrderByPrimaryImageDescUploadedAtAsc(Long bookId);

    List<BookImage> findByBookIdInOrderByPrimaryImageDescUploadedAtAsc(Collection<Long> bookIds);

    Optional<BookImage> findByIdAndBookId(Long id, Long bookId);

    long countByBookId(Long bookId);
}
