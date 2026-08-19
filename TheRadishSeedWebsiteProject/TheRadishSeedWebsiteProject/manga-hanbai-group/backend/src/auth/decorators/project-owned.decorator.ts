import { SetMetadata } from '@nestjs/common';

export const PROJECT_OWNED_KEY = 'projectOwned';

export type ProjectOwnedResource = 'project' | 'manga' | 'submission' | 'application';

export interface ProjectOwnedOptions {
  /** 资源类型，决定如何定位所属项目 */
  resource: ProjectOwnedResource;
  /** id 来源：路由参数 :id（默认）或请求体字段 */
  idSource?: 'param' | 'body';
  /** idSource='body' 时，从请求体哪个字段取 projectId（默认 'projectId'） */
  bodyField?: string;
}

/**
 * 资源归属守卫装饰器：校验当前用户是 admin，或该资源所属项目的负责人（Project.managerId）。
 * 与 RolesGuard 配合使用：RolesGuard 挡角色，ProjectOwnedGuard 挡越权。
 */
export const ProjectOwned = (options: ProjectOwnedOptions) =>
  SetMetadata(PROJECT_OWNED_KEY, options);
