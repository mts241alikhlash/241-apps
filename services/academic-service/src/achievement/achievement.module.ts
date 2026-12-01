import { Module } from '@nestjs/common'
import { AchievementUseCases } from './application/achievement.use-cases.js'
import { AchievementInternalController } from './presentation/http/achievement-internal.controller.js'
import { AchievementController } from './presentation/http/achievement.controller.js'

@Module({
  controllers: [AchievementInternalController, AchievementController],
  providers: [AchievementUseCases],
})
export class AchievementModule {}
