
# Documentación Técnica: Optimización de Paginado y Filtros de Catálogo

## Requerimientos Funcionales

- Crear una tabla de caché o memoria para almacenar datos limpios de productos.
- El servicio debe obtener y procesar los datos de servicios de terceros (precios, SKU, etc.) y almacenarlos en la tabla de caché.
- La tabla de caché debe contener:
    - SKU
    - Imagen
    - Precio
    - Descripción
    - Categoría
    - Nombre del producto
    - Creado por (opcional, para futuro portal de administración)
- Implementar un endpoint de búsqueda que consulte directamente la tabla de caché.
- El endpoint debe soportar paginación (limit y offset).
- El endpoint debe permitir filtrar por rango de precios.
- Los datos deben estar limpios y listos para consumir (ej. precios como números).
- Mantener la misma calidad y estructura de respuesta que las APIs actuales de catálogo y precios.
- El orden de los productos debe ser configurable.

## Requerimientos Técnicos

- Utilizar una base de datos para la tabla de caché.
- Limpiar y transformar los datos antes de guardarlos en la caché (ej. convertir precios de texto a número).
- El endpoint de búsqueda debe ser eficiente y responder rápidamente.
- La paginación se debe implementar con queries a la base de datos (LIMIT y OFFSET).
- Los filtros de precios deben aplicarse en la consulta a la base de datos.
- Se debe mantener la estructura del objeto JSON actual.
- El `variant_id` corresponde al SKU.
- El `media_list` contiene la URL de la imagen del producto.
- El campo `price` debe ser un número sin decimales.
- El `currency_code` (ej. CLP) debe ser almacenado.
- La información de la categoría (ID, descripción, icono) debe ser almacenada.
- El campo `order` es primordial para la ordenación de los productos.
- Se debe considerar el manejo de múltiples imágenes por producto en el futuro.
- Las imágenes deben ser optimizadas en tamaño si es posible.
- Se debe tocar el BFF para agregar el paginado y los filtros.
- Se debe modificar el `CatalogService` para consultar el nuevo `DataSourceAdapter`.
- Se debe modificar el `DataSourceAdapter` para generar las nuevas entidades.
- Crear una entidad para `Currency` para manejar diferentes monedas y precisiones.
