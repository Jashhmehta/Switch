import { Injectable } from '@angular/core';
import type { Resume } from '../models/resume.model';

/**
 * PHASE B STUB.
 *
 * The interface is the one the real implementation will keep, so the job
 * detail page can already be written against it. Nothing calls generate yet:
 * the button that would is rendered disabled.
 */
@Injectable({ providedIn: 'root' })
export class ResumeService {
  generate(jobId: string): Promise<Resume> {
    return Promise.reject(new Error(`Resume generation is not implemented yet (job ${jobId})`));
  }
}
