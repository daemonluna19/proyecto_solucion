package com.electromatic.api.repository.almacen;

import com.electromatic.api.model.almacen.MovimientoInventario;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MovimientoInventarioRepository extends JpaRepository<MovimientoInventario, Long> {
    @org.springframework.data.jpa.repository.Query(value="SELECT COALESCE((SELECT ajuste.cantidad FROM movimiento_inventario ajuste WHERE ajuste.id_material=:material AND ajuste.tipo_movimiento='AJUSTE' ORDER BY ajuste.id_movimiento DESC LIMIT 1),0) + COALESCE(SUM(CASE movimiento.tipo_movimiento WHEN 'INGRESO' THEN movimiento.cantidad WHEN 'SALIDA' THEN -movimiento.cantidad ELSE 0 END),0) FROM movimiento_inventario movimiento WHERE movimiento.id_material=:material AND movimiento.id_movimiento>COALESCE((SELECT MAX(ajuste.id_movimiento) FROM movimiento_inventario ajuste WHERE ajuste.id_material=:material AND ajuste.tipo_movimiento='AJUSTE'),0)",nativeQuery=true)
    java.math.BigDecimal stockActual(@org.springframework.data.repository.query.Param("material") Long material);
}
