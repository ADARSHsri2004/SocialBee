import { Controller, Get, Header } from '@nestjs/common';
import { Public } from '../auth/auth.guard';
import { OpenApiService } from './openapi.service';

@Controller()
export class OpenApiController {
  constructor(private openapi: OpenApiService) {}
  @Public() @Get('openapi.json') spec() {
    return this.openapi.build();
  }
  @Public()
  @Get('docs')
  @Header('content-type', 'text/html')
  docs() {
    return `<!doctype html><html><head><meta charset="utf-8"><title>SocialBee API</title><link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist/swagger-ui.css"></head><body><div id="ui"></div><script src="https://unpkg.com/swagger-ui-dist/swagger-ui-bundle.js"></script><script>SwaggerUIBundle({url:'/v1/openapi.json',dom_id:'#ui'})</script></body></html>`;
  }
}
