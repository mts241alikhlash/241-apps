import 'reflect-metadata'
import { IS_PUBLIC_KEY } from '@mts241alikhlash/nest-core/decorators'
import { ProvisioningTokenGuard } from '@mts241alikhlash/nest-core/guards'
import { AcademicPublicInternalController } from './academic-public-internal.controller.js'
import { GetAcademicPublicSummaryUseCase } from '../../application/use-cases/get-academic-public-summary/get-academic-public-summary.use-case.js'

describe('AcademicPublicInternalController', () => {
  it('marks the controller public and protects it with ProvisioningTokenGuard', () => {
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, AcademicPublicInternalController),
    ).toBe(true)
    expect(
      Reflect.getMetadata('__guards__', AcademicPublicInternalController),
    ).toContain(ProvisioningTokenGuard)
    expect(
      Reflect.getMetadata(
        'THROTTLER:SKIPdefault',
        AcademicPublicInternalController,
      ),
    ).toBe(true)
  })

  it('maps the use-case output through AcademicPublicSummaryResponseDto.fromDomain', async () => {
    const execute = vi.fn().mockResolvedValue({
      academicYear: { name: '2025/2026' },
      curricula: ['Kurikulum Merdeka'],
      primaryCurriculumName: 'Kurikulum Merdeka',
      classroomCount: 1,
      classrooms: ['VII-A'],
      subjectCount: 1,
      grades: [
        {
          id: 'g-7',
          name: 'Kelas VII',
          level: 7,
          curriculumName: 'Kurikulum Merdeka',
          subjectGroups: [
            {
              label: 'Umum & Utama',
              subjects: [{ code: 'MTK', name: 'Matematika' }],
            },
          ],
        },
      ],
      extracurriculars: [
        { id: 'ext-1', name: 'Pramuka', description: 'Kepanduan' },
      ],
    })

    const controller = new AcademicPublicInternalController({
      execute,
    } as unknown as GetAcademicPublicSummaryUseCase)

    await expect(controller.summary()).resolves.toEqual({
      data: {
        academicYear: { name: '2025/2026' },
        curricula: ['Kurikulum Merdeka'],
        primaryCurriculumName: 'Kurikulum Merdeka',
        classroomCount: 1,
        classrooms: ['VII-A'],
        subjectCount: 1,
        grades: [
          {
            id: 'g-7',
            name: 'Kelas VII',
            level: 7,
            curriculumName: 'Kurikulum Merdeka',
            subjectGroups: [
              {
                label: 'Umum & Utama',
                subjects: [{ code: 'MTK', name: 'Matematika' }],
              },
            ],
          },
        ],
        extracurriculars: [
          { id: 'ext-1', name: 'Pramuka', description: 'Kepanduan' },
        ],
      },
    })
    expect(execute).toHaveBeenCalledTimes(1)
  })
})
