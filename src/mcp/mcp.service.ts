import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfluenceService } from '../confluence/confluence.service';
import { marked } from 'marked';
import {
  DocType,
  DocumentDto,
  FunctionalPayload,
  ProjectPayload,
  TechnicalPayload,
  UserStoryPayload,
} from './dto/document.dto';

@Injectable()
export class McpService {
  constructor(private readonly confluenceService: ConfluenceService) { }

  /**
   * @deprecated Use createDocumentation instead. This method will be removed in a future version.
   */
  async documentProject(project: ProjectPayload) {
    const doc: DocumentDto = {
      type: DocType.PROJECT,
      payload: project,
    };
    return this.createDocumentation(doc);
  }

  async createDocumentation(doc: DocumentDto) {
    let title: string;
    let markdown: string;

    switch (doc.type) {
      case DocType.PROJECT:
        title = `Proyecto: ${(doc.payload as ProjectPayload).name}`;
        markdown = this.generateProjectMarkdown(doc.payload as ProjectPayload);
        break;
      case DocType.TECHNICAL:
        title = `Documentación Técnica: ${(doc.payload as TechnicalPayload).componentName}`;
        markdown = this.generateTechnicalMarkdown(doc.payload as TechnicalPayload);
        break;
      case DocType.FUNCTIONAL:
        title = `Requerimiento Funcional: ${(doc.payload as FunctionalPayload).title}`;
        markdown = this.generateFunctionalMarkdown(doc.payload as FunctionalPayload);
        break;
      case DocType.USER_STORY:
        title = `Historia de Usuario: ${(doc.payload as UserStoryPayload).title}`;
        markdown = this.generateUserStoryMarkdown(doc.payload as UserStoryPayload);
        break;
      default:
        throw new BadRequestException(`Tipo de documento no soportado: ${doc.type}`);
    }

    // Convierte el markdown completo al formato de almacenamiento final de Confluence.
    const confluenceContent = await this.convertMarkdownToConfluenceStorageFormat(markdown);

    return this.confluenceService.createOrUpdateChildPage(title, confluenceContent);
  }

  /**
   * Crea o actualiza una página en Confluence directamente desde un contenido de Markdown.
   * @param title El título para la página de Confluence.
   * @param markdownContent El contenido crudo en formato Markdown.
   * @returns La página creada o actualizada en Confluence.
   */
  async createPageFromRawMarkdown(title: string, markdownContent: string) {
    const confluenceContent = await this.convertMarkdownToConfluenceStorageFormat(
      markdownContent,
    );
    return this.confluenceService.createOrUpdateChildPage(title, confluenceContent);
  }

  private generateProjectMarkdown(payload: ProjectPayload): string {
    return `
# ${payload.name}

## 📌 Descripción
${payload.description}

## 👥 Equipo
${payload.team.map((member) => `- ${member}`).join('\n')}

## 🎯 Objetivos
${payload.goals.map((goal) => `- ${goal}`).join('\n')}

## ✅ Criterios de Aceptación
${(payload.acceptanceCriteria || []).map((c) => `- ${c}`).join('\n') || 'N/A'}

## ⚙️ Comentarios Técnicos
${payload.technicalComments || 'N/A'}

## 📂 Casos de Uso
${(payload.useCases || []).map((u) => `- ${u}`).join('\n') || 'N/A'}
`;
  }

  private generateTechnicalMarkdown(payload: TechnicalPayload): string {
    const apiEndpoints = (payload.apiEndpoints || [])
      .map((e) => `| ${e.method} | \`${e.path}\` | ${e.description} |`)
      .join('\n');

    const contracts = (payload.integrationContracts || [])
      .map((c) => `| ${c.name} | ${c.version} | ${c.provider} | ${c.details} |`)
      .join('\n');

    const mocks = (payload.integrationMocks || [])
      .map(
        (m) =>
          `#### ${m.description}\n**Endpoint:** \`${m.endpoint}\`\n\n**Request:**\n\`\`\`json\n${JSON.stringify(m.request, null, 2)}\n\`\`\`\n\n**Response:**\n\`\`\`json\n${JSON.stringify(m.response, null, 2)}\n\`\`\`\n`,
      )
      .join('\n---\n');

    const dependencies = (payload.dependencies || []).map((d) => `- ${d.name}: ${d.version}`).join('\n');

    return `
# Documentación Técnica: ${payload.componentName}

## 🏛️ Arquitectura
${payload.architecture}

### Diagrama de Arquitectura
${payload.architectureDiagramDescription || 'No se proporcionó descripción.'}

\`\`\`mermaid
${payload.mermaidDiagram || 'graph TD;\n    A[Componente] --> B(Dependencia);'}
\`\`\`

## 🔗 Dependencias
${dependencies || 'N/A'}

## 🔌 Endpoints de API
| Método | Ruta | Descripción |
|---|---|---|
${apiEndpoints || '| N/A | N/A | N/A |'}

## 📡 Protocolo de Comunicación
${payload.communicationProtocol || 'No especificado.'}

## 📜 Contratos de Integración
| Nombre | Versión | Proveedor | Detalles |
|---|---|---|---|
${contracts || '| N/A | N/A | N/A | N/A |'}

## 🎭 Mocks de Integración
${mocks || 'No hay mocks definidos.'}

## 🗃️ Modelo de Datos
\`\`\`json
${JSON.stringify(payload.dataModel || {}, null, 2)}
\`\`\`

## ⚙️ Comentarios Adicionales
${payload.additionalComments || 'N/A'}
`;
  }

  /**
   * Convierte una cadena de Markdown completa al formato de almacenamiento de Confluence (XHTML),
   * manejando casos especiales como los diagramas de Mermaid para que no sean procesados incorrectamente.
   * @param markdown El contenido completo en Markdown.
   * @returns Una cadena en formato de almacenamiento de Confluence.
   */
  private async convertMarkdownToConfluenceStorageFormat(markdown: string): Promise<string> {
    const placeholders = new Map<string, string>();
    let placeholderId = 0;

    // 1. Encuentra todos los bloques de Mermaid y reemplázalos con un marcador de posición.
    //    Almacena el macro XML real de Confluence en un mapa.
    const mermaidReplacedMarkdown = markdown.replace(
      /```mermaid\n([\s\S]*?)\n```/g,
      (_match, diagramCode) => {
        const placeholder = `__MERMAID_PLACEHOLDER_${placeholderId++}__`;
        const macro = `<ac:structured-macro ac:name="mermaid">
  <ac:plain-text-body><![CDATA[${diagramCode.trim()}]]></ac:plain-text-body>
</ac:structured-macro>`;
        placeholders.set(placeholder, macro);
        return placeholder;
      },
    );

    // 2. Convierte el resto del Markdown a HTML estándar.
    let html = await marked(mermaidReplacedMarkdown);

    // 3. Hacemos el HTML compatible con XHTML manualmente para Confluence.
    // Esto es crucial para que elementos vacíos como <input>, <hr>, <br> e <img> sean válidos.
    // Reemplaza <input ...> con <input ... />
    html = html.replace(/<input([^>]+)>/g, '<input$1 />');
    // Reemplaza <hr> con <hr />
    html = html.replace(/<hr>/g, '<hr />');
    // Reemplaza <br> con <br />
    html = html.replace(/<br>/g, '<br />');
    // Reemplaza <img> con <img />
    html = html.replace(/<img([^>]+)>/g, '<img$1 />');

    // 4. Reemplaza los marcadores de posición con el macro XML real y sin escapar de Confluence.
    for (const [placeholder, macro] of placeholders.entries()) {
      // `marked` podría envolver el marcador de posición en etiquetas <p>. Necesitamos reemplazar todo el párrafo.
      const pRegex = new RegExp(`<p>${placeholder}</p>`);
      html = html.replace(pRegex, macro);
    }

    return html;
  }

  private generateFunctionalMarkdown(payload: FunctionalPayload): string {
    const transcriptionBlock = payload.transcriptionVtt
      ? `---
## 📼 Transcripción del Flujo (.vtt)

\`\`\`
${payload.transcriptionVtt}
\`\`\`
`
      : '';

    return `
# Requerimiento Funcional: ${payload.title}

---

## 1. Contexto
${payload.context}

---

## 2. Alcance
- **Sistemas Involucrados:** ${(payload.scope.systems || []).join(', ')}
- **Fase:** ${payload.scope.mvp ? 'MVP' : 'Rollout Futuro'}
- **Tipo:** ${payload.scope.type}

---

## 3. Descripción Funcional
### Flujo
${payload.functionalDescription.flow}

### Reglas de Negocio
${(payload.functionalDescription.rules || []).map((r) => `- ${r}`).join('\n')}

### Roles y Permisos
${payload.functionalDescription.rolesAndPermissions}

### Mensajes y Estados
${payload.functionalDescription.messages || 'No especificados.'}

---

## 4. Integraciones y Dependencias
- **Sistemas a Integrar:** ${(payload.integrations.systems || []).join(', ')}
- **Contratos:** ${payload.integrations.contracts || 'No especificados.'}
- **Dependencias:** ${(payload.integrations.dependencies || []).map((d) => `- ${d}`).join('\n')}

---

## 5. Criterios de Aceptación
${(payload.acceptanceCriteria || []).map((c) => `- [ ] ${c}`).join('\n')}

---

## 6. Consideraciones Técnicas
${(payload.technicalConsiderations || []).map((c) => `- ${c}`).join('\n') || 'Ninguna.'}

---

## 7. Temas Pendientes y Riesgos
${(payload.pendingIssues || []).map((i) => `- ${i}`).join('\n') || 'Ninguno.'}

---

## 8. Observaciones Adicionales
${payload.additionalObservations || 'Ninguna.'}

${transcriptionBlock}`;
  }

  private generateUserStoryMarkdown(payload: UserStoryPayload): string {
    return `
# Historia de Usuario: ${payload.title}

**Como** ${payload.role}  
**Quiero** ${payload.goal}  
**Para** ${payload.benefit}

---

## ✅ Criterios de Aceptación
${(payload.acceptanceCriteria || []).map((c) => `- ${c}`).join('\n')}
    `;
  }
}
