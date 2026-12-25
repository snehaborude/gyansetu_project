package com.gyansetu.repository;

import com.gyansetu.entity.Role;
import com.gyansetu.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

/**
 * Repository interface for accessing the {@code users} table.
 * Extending JpaRepository gives CRUD methods (save, findById, findAll, deleteById)
 * without writing boilerplate SQL. Spring Data JPA generates the implementation at runtime.
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // Finds a user by email address (returns Optional.empty() if not found).
    // Generated SQL: SELECT * FROM users WHERE email = ?
    Optional<User> findByEmail(String email);

    // Checks whether an account already exists with this email address.
    // Generated SQL: SELECT u.id FROM users u WHERE u.email = ? LIMIT 1
    boolean existsByEmail(String email);

    List<User> findAllByOrderByCreatedAtDesc();

    long countByRole(Role role);
}
