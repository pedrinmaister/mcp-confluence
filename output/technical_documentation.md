
# Documentación Técnica: nestjs-mcp-confluence

## 🏛️ Arquitectura

El proyecto `nestjs-mcp-confluence` es una aplicación NestJS diseñada para actuar como un "Motor de Creación de Páginas" (MCP) para Confluence. Su propósito principal es recibir datos estructurados o no estructurados (como transcripciones o archivos Markdown), procesarlos y generar documentación técnica o funcional estandarizada en una instancia de Confluence.

La arquitectura se centra en tres módulos principales:

1.  **`AppModule`**: El módulo raíz que importa la configuración global y el `McpModule`.
2.  **`McpModule`**: El corazón de la aplicación. Orquesta la lógica para manejar las solicitudes, procesar los datos y publicarlos.
    *   **`McpController`**: Expone los endpoints de la API para recibir los datos.
    *   **`McpService`**: Contiene la lógica para transformar los payloads en contenido Markdown estructurado.
    *   **`AgentService`**: Se integra con una IA generativa (Google Gemini) para analizar contenido no estructurado y convertirlo en un payload JSON válido.
3.  **`ConfluenceModule`**: (Implícito a través de `ConfluenceService`) Maneja toda la comunicación con la API de Confluence.

### Diagrama de Arquitectura

```mermaid
graph TD;
    subgraph "Cliente (Usuario/CI/CD)"
        A[API Request]
    end

    subgraph "nestjs-mcp-confluence"
        B(McpController)
        C(McpService)
        D(AgentService)
        E(ConfluenceService)
        F[Google Generative AI]
        G[Confluence API]
    end

    A --> B;
    B --> C;
    B --> D;
    C --> E;
    D --> F;
    E --> G;
```

## 🔗 Dependencias

| Nombre                  | Versión   | Descripción                               |
| ----------------------- | --------- | ----------------------------------------- |
| `@nestjs/common`        | `^11.1.5` | Módulo principal de NestJS.               |
| `@nestjs/core`          | `^11.1.5` | Core de la aplicación NestJS.             |
| `@nestjs/config`        | `^4.0.2`  | Manejo de variables de entorno.           |
| `@nestjs/platform-express` | `^11.1.5` | Adaptador de Express para NestJS.         |
| `axios`                 | `^1.5.0`  | Cliente HTTP para la API de Confluence.   |
| `@google/generative-ai` | `^0.24.1` | SDK para la API de Google Gemini.         |
| `marked`                | `^9.0.0`  | Compilador de Markdown a HTML.            |
| `class-validator`       | `^0.14.2` | Validación de DTOs.                       |
| `class-transformer`     | `^0.5.1`  | Transformación de objetos.                |

## 🔌 Endpoints de API

| Método | Ruta                    | Descripción                                                                                             |
| ------ | ----------------------- | ------------------------------------------------------------------------------------------------------- |
| `POST` | `/mcp/document`         | Crea un documento en Confluence a partir de un payload JSON estructurado (`DocumentDto`).                |
| `POST` | `/mcp/agent/transcribe` | Recibe una transcripción de texto, la envía a la IA para su análisis y crea un documento funcional.      |
| `POST` | `/mcp/agent/markdown-file` | Recibe un archivo Markdown, lo envía a la IA para su análisis y crea un documento funcional.            |
| `POST` | `/mcp/markdown-direct`  | Recibe un archivo Markdown y lo publica directamente en Confluence sin análisis de IA.                  |

## 📡 Protocolo de Comunicación

La comunicación con la API de Confluence se realiza a través de **HTTPS**, utilizando la API REST de Confluence. Las solicitudes se autentican mediante un **Bearer Token**.

## 📜 Contratos de Integración

| Nombre                | Versión | Proveedor           | Detalles                                                                                             |
| --------------------- | ------- | ------------------- | ---------------------------------------------------------------------------------------------------- |
| Confluence REST API   | v2      | Atlassian           | Se utiliza para crear, actualizar y buscar páginas de Confluence.                                    |
| Google Generative AI  | v1beta  | Google              | Se utiliza el modelo `gemini-pro` para analizar texto y generar contenido estructurado en formato JSON. |

## 🗃️ Modelo de Datos

El modelo de datos principal se define en los DTOs (`src/mcp/dto/*.dto.ts`). Los más importantes son:

*   **`DocumentDto`**: El DTO principal que encapsula cualquier tipo de documento. Contiene un `type` (enum `DocType`) y un `payload`.
*   **Payloads (`ProjectPayload`, `TechnicalPayload`, `FunctionalPayload`, `UserStoryPayload`)**: Interfaces que definen la estructura de los datos para cada tipo de documento.
*   **`MarkdownUploadDto`**: DTO para el endpoint `/mcp/markdown-direct`, que permite pasar un título opcional.
*   **`TranscribeDto`**: DTO para el endpoint `/mcp/agent/transcribe`, que contiene la transcripción.

## ⚙️ Comentarios Adicionales

*   **Seguridad**: La aplicación utiliza un middleware simple para validar un `X-API-Key` en todas las solicitudes entrantes. Además, se deshabilita la validación de certificados SSL para la comunicación con Confluence, lo cual es un riesgo de seguridad y solo debe usarse en entornos de desarrollo.
*   **Manejo de Errores**: La aplicación utiliza las excepciones integradas de NestJS (`BadRequestException`, `InternalServerErrorException`) para manejar errores de validación y fallos en la comunicación con servicios externos.
*   **IA Generativa**: El `AgentService` es responsable de interactuar con la IA. Construye prompts específicos para guiar a la IA en la extracción de información y la generación de JSON estructurado. Incluye una función para limpiar la respuesta de la IA, eliminando los bloques de código que a veces la rodean.
