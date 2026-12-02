import { Injectable } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';
import { RequestMethod } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe } from '../common/zod.pipe';

const ROUTE_ARGS = '__routeArguments__';
const BODY_TYPE = 3; // RouteParamtypes.BODY

/**
 * Builds the OpenAPI 3.1 document from the controllers themselves: routes and verbs from Nest's metadata,
 * request bodies from the Zod schema each route already validates with. Nothing is written twice.
 * Responses are listed by status only; they are not described as schemas.
 */
@Injectable()
export class OpenApiService {
  constructor(private discovery: DiscoveryService) {}

  build() {
    const paths: Record<string, Record<string, unknown>> = {};
    for (const w of this.discovery.getControllers()) {
      const ctor = w.metatype as (new (...a: never[]) => object) | null;
      if (!ctor) continue;
      const base = Reflect.getMetadata('path', ctor) as string | undefined;
      const classRoles = Reflect.getMetadata('roles', ctor) as string[] | undefined;
      for (const name of Object.getOwnPropertyNames(ctor.prototype)) {
        const fn = ctor.prototype[name];
        const verb = Reflect.getMetadata('method', fn) as number | undefined;
        if (verb === undefined) continue;
        const sub = (Reflect.getMetadata('path', fn) as string) ?? '';
        const path =
          '/v1/' +
          [base, sub]
            .filter((p) => p && p !== '/')
            .join('/')
            .replace(/:(\w+)/g, '{$1}');
        const args = Reflect.getMetadata(ROUTE_ARGS, ctor, name) ?? {};
        const body = Object.entries(args).find(([k]) => k.startsWith(`${BODY_TYPE}:`))?.[1] as { pipes?: unknown[] } | undefined;
        const schema = body?.pipes?.find((p): p is ZodPipe<unknown> => p instanceof ZodPipe) as unknown as { schema: z.ZodType } | undefined;
        const isPublic = Reflect.getMetadata('public', fn) === true;
        const roles = (Reflect.getMetadata('roles', fn) ?? classRoles) as string[] | undefined;
        const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({ name: m[1], in: 'path', required: true, schema: { type: 'string' } }));
        const status = Reflect.getMetadata('__httpCode__', fn) ?? (verb === RequestMethod.POST ? 201 : 200);
        (paths[path] ??= {})[RequestMethod[verb].toLowerCase()] = {
          operationId: `${base ?? 'root'}_${name}`.replace(/\W+/g, '_'),
          tags: [base ?? 'root'],
          ...(roles ? { description: `Requires role: ${roles.join(', ')}.` } : {}),
          ...(isPublic ? { security: [] } : { security: [{ bearer: [] }] }),
          ...(params.length ? { parameters: params } : {}),
          ...(schema
            ? { requestBody: { required: true, content: { 'application/json': { schema: z.toJSONSchema(schema.schema, { target: 'draft-2020-12' }) } } } }
            : {}),
          responses: {
            [status]: { description: 'Success' },
            400: { description: 'Validation failed' },
            ...(isPublic ? {} : { 401: { description: 'Missing or expired access token' } }),
            ...(roles ? { 403: { description: 'Role not allowed' } } : {}),
          },
        };
      }
    }
    return {
      openapi: '3.1.0',
      info: { title: 'SocialBee API', version: '0.1.0' },
      servers: [{ url: '/' }],
      components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } } },
      paths,
    };
  }
}
