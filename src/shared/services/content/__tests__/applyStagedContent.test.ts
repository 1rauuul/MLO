import { applyPendingContent } from '@/shared/services/content/remote/applyStagedContent';
import { applyStoredV3Content } from '@/shared/services/content/applyV3Content';
import { applyStagedClassReleases } from '@/shared/services/content/classSync';

jest.mock('@/shared/services/content/applyV3Content', () => ({
  applyStoredV3Content: jest.fn(),
}));
jest.mock('@/shared/services/content/classSync', () => ({
  applyStagedClassReleases: jest.fn(),
}));

const mockApplyCourses = jest.mocked(applyStoredV3Content);
const mockApplyClasses = jest.mocked(applyStagedClassReleases);

describe('applyPendingContent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('aplica los grupos aunque falle un curso', async () => {
    mockApplyCourses.mockResolvedValueOnce({ failed: ['course-1'] });
    mockApplyClasses.mockResolvedValueOnce({ failed: [] });

    const result = await applyPendingContent({} as never);

    expect(mockApplyClasses).toHaveBeenCalledTimes(1);
    expect(result.failed).toEqual(['course-1']);
    expect(result.failedCourses).toEqual(['course-1']);
    expect(result.failedClasses).toEqual([]);
  });

  it('conserva fallos separados de cursos y grupos', async () => {
    mockApplyCourses.mockResolvedValueOnce({ failed: ['course-1'] });
    mockApplyClasses.mockResolvedValueOnce({ failed: ['class-1'] });

    const result = await applyPendingContent({} as never);

    expect(result.failed).toEqual(['course-1', 'class-1']);
    expect(result.failedCourses).toEqual(['course-1']);
    expect(result.failedClasses).toEqual(['class-1']);
  });
});
