import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosResponse } from 'axios';
import * as https from 'https';

// ADVERTENCIA: 'rejectUnauthorized: false' deshabilita la validación de certificados SSL/TLS.
// Esto es útil para entornos de desarrollo con certificados autofirmados,
// pero es un RIESGO DE SEGURIDAD en producción.
// Para producción, use un certificado válido o configure un trust store.
const httpsAgent = new https.Agent({
  rejectUnauthorized: false,
});

export interface ConfluencePage {
  id: string;
  type: string;
  title: string;
  version: {
    number: number;
  };
}

@Injectable()
export class ConfluenceService {
  private readonly logger = new Logger(ConfluenceService.name);
  private baseUrl: string;
  private spaceKey: string;
  private authHeader: Record<string, string>;
  private rootPageTitle = 'Celebremos | MVP';

  constructor(private configService: ConfigService) {
    this.baseUrl = this.configService.get<string>('CONFLUENCE_URL');
    this.spaceKey = this.configService.get<string>('CONFLUENCE_SPACE');

    if (!this.baseUrl || !this.spaceKey) {
      throw new Error('❌ Variables CONFLUENCE_URL o CONFLUENCE_SPACE no definidas en .env');
    }

    const token = this.configService.get<string>('CONFLUENCE_TOKEN');
    if (!token) {
      throw new Error('❌ Variable CONFLUENCE_TOKEN no definida en .env');
    }

    this.authHeader = {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };

    this.logger.log(`✅ ConfluenceService inicializado con baseUrl: ${this.baseUrl}`);
  }

  private async getRootPageId(): Promise<string> {
    try {
      const res: AxiosResponse<{ results: ConfluencePage[] }> = await axios.get(`${this.baseUrl}/rest/api/content`, {
        headers: this.authHeader,
        params: {
          title: this.rootPageTitle,
          spaceKey: this.spaceKey,
          expand: 'version',
        },
        httpsAgent,
      });
      const rootPage = res.data.results[0];
      if (!rootPage) throw new Error(`No se encontró la página base: ${this.rootPageTitle}`);
      this.logger.log(`✅ Página raíz encontrada: ${rootPage.id}`);
      return rootPage.id;
    } catch (error) {
      this.logger.error(`❌ Error obteniendo root page: ${error.message}`);
      throw error;
    }
  }

  /**
   * Finds a Confluence page by its title within the configured space.
   * @param title The title of the page to find.
   * @returns The page object if found, otherwise null.
   */
  async findPageByTitle(title: string): Promise<ConfluencePage | null> {
    try {
      const res: AxiosResponse<{ results: ConfluencePage[] }> = await axios.get(`${this.baseUrl}/rest/api/content`, {
        headers: this.authHeader,
        params: {
          title,
          spaceKey: this.spaceKey,
          expand: 'version',
        },
        httpsAgent,
      });
      return res.data.results[0] || null;
    } catch (error) {
      this.logger.error(`Error buscando página: ${error.message}`, error.stack);
      return null;
    }
  }

  /**
   * Creates a new page in Confluence.
   * @param title The title of the new page.
   * @param content The HTML content for the page (Confluence storage format).
   * @param parentId The ID of the parent page.
   * @returns The created page data.
   */
  async createPage(title: string, content: string, parentId?: string): Promise<ConfluencePage> {
    const body = {
      type: 'page',
      title,
      space: { key: this.spaceKey },
      ancestors: parentId ? [{ id: parentId }] : [],
      body: {
        storage: {
          value: content,
          representation: 'storage',
        },
      },
    };

    try {
      const res = await axios.post<ConfluencePage>(`${this.baseUrl}/rest/api/content`, body, {
        headers: this.authHeader,
        httpsAgent,
      });
      this.logger.log(`✅ Página creada: ${title}`);
      return res.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        this.logger.error(`❌ Error creando página en Confluence: ${error.message}`);
        this.logger.error('Detalles del error:', JSON.stringify(error.response.data, null, 2));
      } else {
        this.logger.error('❌ Error inesperado en createPage', error);
      }
      throw error;
    }
  }

  /**
   * Updates an existing page in Confluence.
   * @param pageId The ID of the page to update.
   * @param currentVersion The current version number of the page.
   * @param title The new title for the page.
   * @param content The new HTML content for the page.
   * @returns The updated page data.
   */
  async updatePage(pageId: string, currentVersion: number, title: string, content: string): Promise<ConfluencePage> {
    const body = {
      id: pageId,
      type: 'page',
      title,
      space: { key: this.spaceKey },
      version: { number: currentVersion + 1 },
      body: {
        storage: {
          value: content,
          representation: 'storage',
        },
      },
    };

    try {
      const res = await axios.put<ConfluencePage>(`${this.baseUrl}/rest/api/content/${pageId}`, body, {
        headers: this.authHeader,
        httpsAgent,
      });
      this.logger.log(`✅ Página actualizada: ${title}`);
      return res.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        this.logger.error(`❌ Error actualizando página en Confluence: ${error.message}`);
        this.logger.error('Detalles del error:', JSON.stringify(error.response.data, null, 2));
      } else {
        this.logger.error('❌ Error inesperado en updatePage', error);
      }
      throw error;
    }
  }

  /**
   * Creates a new page or updates an existing one under the root page.
   * @param title The title of the page.
   * @param content The final HTML content for the page.
   * @returns The created or updated page data.
   */
  async createOrUpdateChildPage(title: string, content: string): Promise<ConfluencePage> {
    const parentId = await this.getRootPageId();
    const existingPage = await this.findPageByTitle(title);

    if (existingPage) {
      return this.updatePage(existingPage.id, existingPage.version.number, title, content);
    } else {
      return this.createPage(title, content, parentId);
    }
  }
}
