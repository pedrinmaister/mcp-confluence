export enum DocType {
    PROJECT = 'PROJECT',
    TECHNICAL = 'TECHNICAL',
    FUNCTIONAL = 'FUNCTIONAL',
    USER_STORY = 'USER_STORY',
}

export interface ProjectPayload {
    name: string;
    description: string;
    team: string[];
    goals: string[];
    acceptanceCriteria?: string[];
    technicalComments?: string;
    useCases?: string[];
}

export interface TechnicalPayload {
    componentName: string;
    architecture: string;
    architectureDiagramDescription?: string;
    mermaidDiagram?: string;
    dependencies: { name: string; version: string }[];
    apiEndpoints?: { method: string; path: string; description: string }[];
    dataModel?: Record<string, any>;
    additionalComments?: string;
    communicationProtocol?: string;
    integrationContracts?: {
        name: string;
        version: string;
        provider: string;
        details: string;
    }[];
    integrationMocks?: {
        endpoint: string;
        description: string;
        request: Record<string, any>;
        response: Record<string, any>;
    }[];
}

export interface FunctionalPayload {
    title: string;
    context: string;
    scope: {
        systems: string[];
        mvp: boolean;
        type: 'Adaptation' | 'New Feature' | 'Improvement';
    };
    functionalDescription: {
        flow: string;
        rules: string[];
        rolesAndPermissions: string;
        messages?: string;
    };
    integrations: {
        systems: string[];
        contracts?: string;
        dependencies: string[];
    };
    acceptanceCriteria: string[];
    technicalConsiderations?: string[];
    pendingIssues?: string[];
    additionalObservations?: string;
    transcriptionVtt?: string;
}

export interface UserStoryPayload {
    title: string;
    role: string; // Como [rol]
    goal: string; // quiero [objetivo]
    benefit: string; // para [beneficio]
    acceptanceCriteria: string[];
}

export class DocumentDto {
    type: DocType;
    payload:
        | ProjectPayload
        | TechnicalPayload
        | FunctionalPayload
        | UserStoryPayload;
}
