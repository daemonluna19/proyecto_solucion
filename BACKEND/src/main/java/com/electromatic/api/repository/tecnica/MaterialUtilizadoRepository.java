package com.electromatic.api.repository.tecnica;

import com.electromatic.api.model.tecnica.MaterialUtilizado;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MaterialUtilizadoRepository extends JpaRepository<MaterialUtilizado, Long> {
    List<MaterialUtilizado> findByIdMantenimiento(Long idMantenimiento);
}
