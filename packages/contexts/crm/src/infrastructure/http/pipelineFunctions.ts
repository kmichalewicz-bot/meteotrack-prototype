import { onCall } from 'firebase-functions/v2/https';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import { createPipelineId } from '@meteotrack/shared-kernel';
import { Pipeline } from '../../domain/entities/Pipeline';
import type { PipelineStageProps } from '../../domain/entities/Pipeline';
import { FirestorePipelineRepository } from '../persistence/FirestorePipelineRepository';
import { requireStaffPermission, getDb, mapCrmError } from './helpers';

// ---------------------------------------------------------------------------
// Serialization helper
// ---------------------------------------------------------------------------

function serializePipeline(p: Pipeline) {
  return {
    id: p.id as string,
    name: p.name,
    description: p.description,
    isDefault: p.isDefault,
    stages: p.stages,
    isActive: p.isActive,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

// ---------------------------------------------------------------------------
// crmCreatePipeline
// ---------------------------------------------------------------------------

export const crmCreatePipeline = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.pipeline.write');
      const db = getDb();

      const data = request.data as {
        name: string;
        description?: string | null;
        isDefault?: boolean;
        stages?: PipelineStageProps[];
      };

      const pipelineId = createPipelineId(crypto.randomUUID());

      const pipeline = Pipeline.create({
        id: pipelineId,
        name: data.name,
        description: data.description,
        isDefault: data.isDefault,
        stages: data.stages,
      });

      const repo = new FirestorePipelineRepository(db);
      await repo.save(pipeline);

      return { pipelineId: pipelineId as string };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmUpdatePipeline
// ---------------------------------------------------------------------------

export const crmUpdatePipeline = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.pipeline.write');
      const db = getDb();

      const data = request.data as {
        pipelineId: string;
        name?: string;
        description?: string | null;
        stages?: PipelineStageProps[];
        reorderStageIds?: string[];
        addStage?: PipelineStageProps;
        removeStageId?: string;
        setDefault?: boolean;
      };

      const repo = new FirestorePipelineRepository(db);
      const pipeline = await repo.findById(createPipelineId(data.pipelineId));
      if (!pipeline) {
        throw new HttpsError('not-found', 'Pipeline not found');
      }

      // Update name/description
      if (data.name || data.description !== undefined) {
        pipeline.updateDetails({
          name: data.name,
          description: data.description,
        });
      }

      // Replace all stages if provided
      if (data.stages) {
        // Remove existing stages
        for (const s of pipeline.stages) {
          pipeline.removeStage(s.id);
        }
        // Add new stages
        for (const stage of data.stages) {
          pipeline.addStage(stage);
        }
      }

      // Add a single stage
      if (data.addStage) {
        pipeline.addStage(data.addStage);
      }

      // Remove a single stage
      if (data.removeStageId) {
        pipeline.removeStage(data.removeStageId);
      }

      // Reorder stages
      if (data.reorderStageIds) {
        pipeline.reorderStages(data.reorderStageIds);
      }

      // Set as default
      if (data.setDefault) {
        pipeline.setDefault();
      }

      await repo.save(pipeline);

      return { success: true };
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmGetPipeline
// ---------------------------------------------------------------------------

export const crmGetPipeline = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.pipeline.read');
      const db = getDb();

      const data = request.data as { pipelineId: string };

      const repo = new FirestorePipelineRepository(db);
      const pipeline = await repo.findById(createPipelineId(data.pipelineId));
      if (!pipeline) {
        throw new HttpsError('not-found', 'Pipeline not found');
      }

      return serializePipeline(pipeline);
    } catch (err) {
      mapCrmError(err);
    }
  },
);

// ---------------------------------------------------------------------------
// crmListPipelines
// ---------------------------------------------------------------------------

export const crmListPipelines = onCall(
  { region: 'europe-west1' },
  async (request: CallableRequest) => {
    try {
      requireStaffPermission(request, 'crm.pipeline.read');
      const db = getDb();

      const repo = new FirestorePipelineRepository(db);
      const pipelines = await repo.listAll();

      return {
        pipelines: pipelines.map(serializePipeline),
      };
    } catch (err) {
      mapCrmError(err);
    }
  },
);
