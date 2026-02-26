import { describe, it, expect } from 'vitest';
import { Pipeline } from '../domain/entities/Pipeline';
import type { PipelineStageProps } from '../domain/entities/Pipeline';
import { TEST_PIPELINE_ID, makePipelineStage } from './fixtures';

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('Pipeline', () => {
  describe('create()', () => {
    it('defaults stages=[], isDefault=false, isActive=true with minimal params', () => {
      const pipeline = Pipeline.create({
        id: TEST_PIPELINE_ID,
        name: 'Sprzedaz Agro',
      });

      expect(pipeline.id).toBe(TEST_PIPELINE_ID);
      expect(pipeline.name).toBe('Sprzedaz Agro');
      expect(pipeline.description).toBeNull();
      expect(pipeline.stages).toEqual([]);
      expect(pipeline.isDefault).toBe(false);
      expect(pipeline.isActive).toBe(true);
      expect(pipeline.createdAt).toBeDefined();
      expect(pipeline.updatedAt).toBeDefined();

      const events = pipeline.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('crm.pipeline.created');
    });

    it('creates with provided stages', () => {
      const stages: PipelineStageProps[] = [
        makePipelineStage('stage-lead', 'Lead', 10, 'open', 0),
        makePipelineStage('stage-contact', 'Kontakt', 30, 'open', 1),
        makePipelineStage('stage-won', 'Wygrana', 100, 'won', 2),
      ];

      const pipeline = Pipeline.create({
        id: TEST_PIPELINE_ID,
        name: 'Pipeline ze stagami',
        description: 'Testowy pipeline',
        isDefault: true,
        stages,
      });

      expect(pipeline.stages).toHaveLength(3);
      expect(pipeline.stages[0].name).toBe('Lead');
      expect(pipeline.stages[2].type).toBe('won');
      expect(pipeline.description).toBe('Testowy pipeline');
      expect(pipeline.isDefault).toBe(true);
    });
  });

  describe('updateDetails()', () => {
    it('changes name and description, emits crm.pipeline.updated', () => {
      const pipeline = Pipeline.create({
        id: TEST_PIPELINE_ID,
        name: 'Stara nazwa',
      });
      pipeline.clearDomainEvents();

      pipeline.updateDetails({
        name: 'Nowa nazwa pipeline',
        description: 'Zaktualizowany opis',
      });

      expect(pipeline.name).toBe('Nowa nazwa pipeline');
      expect(pipeline.description).toBe('Zaktualizowany opis');

      const events = pipeline.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('crm.pipeline.updated');
    });
  });

  describe('addStage()', () => {
    it('adds a stage and emits crm.pipeline.stage_added', () => {
      const pipeline = Pipeline.create({
        id: TEST_PIPELINE_ID,
        name: 'Pipeline',
      });
      pipeline.clearDomainEvents();

      const stage = makePipelineStage('stage-new', 'Nowy Etap', 50, 'open', 0);
      pipeline.addStage(stage);

      expect(pipeline.stages).toHaveLength(1);
      expect(pipeline.stages[0].name).toBe('Nowy Etap');
      expect(pipeline.stages[0].probability).toBe(50);

      const events = pipeline.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('crm.pipeline.stage_added');
      expect(events[0].stageId).toBe('stage-new');
      expect(events[0].stageName).toBe('Nowy Etap');
    });
  });

  describe('removeStage()', () => {
    it('removes a stage by id and emits crm.pipeline.stage_removed', () => {
      const stages: PipelineStageProps[] = [
        makePipelineStage('stage-a', 'Etap A', 20, 'open', 0),
        makePipelineStage('stage-b', 'Etap B', 40, 'open', 1),
      ];
      const pipeline = Pipeline.create({
        id: TEST_PIPELINE_ID,
        name: 'Pipeline',
        stages,
      });
      pipeline.clearDomainEvents();

      pipeline.removeStage('stage-a');

      expect(pipeline.stages).toHaveLength(1);
      expect(pipeline.stages[0].id).toBe('stage-b');

      const events = pipeline.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('crm.pipeline.stage_removed');
      expect(events[0].stageId).toBe('stage-a');
    });
  });

  describe('reorderStages()', () => {
    it('reorders stages by given ID array and updates sortOrder', () => {
      const stages: PipelineStageProps[] = [
        makePipelineStage('stage-x', 'X', 10, 'open', 0),
        makePipelineStage('stage-y', 'Y', 30, 'open', 1),
        makePipelineStage('stage-z', 'Z', 60, 'open', 2),
      ];
      const pipeline = Pipeline.create({
        id: TEST_PIPELINE_ID,
        name: 'Pipeline',
        stages,
      });

      pipeline.reorderStages(['stage-z', 'stage-x', 'stage-y']);

      expect(pipeline.stages).toHaveLength(3);
      expect(pipeline.stages[0].id).toBe('stage-z');
      expect(pipeline.stages[0].sortOrder).toBe(0);
      expect(pipeline.stages[1].id).toBe('stage-x');
      expect(pipeline.stages[1].sortOrder).toBe(1);
      expect(pipeline.stages[2].id).toBe('stage-y');
      expect(pipeline.stages[2].sortOrder).toBe(2);
    });
  });

  describe('setDefault()', () => {
    it('sets isDefault to true', () => {
      const pipeline = Pipeline.create({
        id: TEST_PIPELINE_ID,
        name: 'Pipeline',
      });
      expect(pipeline.isDefault).toBe(false);

      pipeline.setDefault();

      expect(pipeline.isDefault).toBe(true);
    });
  });

  describe('deactivate()', () => {
    it('sets isActive=false and emits crm.pipeline.deactivated', () => {
      const pipeline = Pipeline.create({
        id: TEST_PIPELINE_ID,
        name: 'Pipeline',
      });
      pipeline.clearDomainEvents();
      expect(pipeline.isActive).toBe(true);

      pipeline.deactivate();

      expect(pipeline.isActive).toBe(false);

      const events = pipeline.domainEvents;
      expect(events).toHaveLength(1);
      expect(events[0].eventType).toBe('crm.pipeline.deactivated');
    });
  });

  describe('reconstitute()', () => {
    it('creates a Pipeline without emitting domain events', () => {
      const stages: PipelineStageProps[] = [
        makePipelineStage('stage-lead', 'Lead', 10, 'open', 0),
      ];
      const now = { seconds: Math.floor(Date.now() / 1000), nanoseconds: 0 };

      const pipeline = Pipeline.reconstitute(TEST_PIPELINE_ID, {
        name: 'Reconstituted Pipeline',
        description: 'Z bazy danych',
        isDefault: true,
        stages,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });

      expect(pipeline.id).toBe(TEST_PIPELINE_ID);
      expect(pipeline.name).toBe('Reconstituted Pipeline');
      expect(pipeline.description).toBe('Z bazy danych');
      expect(pipeline.isDefault).toBe(true);
      expect(pipeline.stages).toHaveLength(1);
      expect(pipeline.domainEvents).toHaveLength(0);
    });
  });
});
