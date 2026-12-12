> For the complete documentation index, see [llms.txt](/llms.txt)

# scaffolder

> The Software Templates API lets you inspect templates and installed actions,

import ApiLogo from "@theme/ApiLogo";
import Heading from "@theme/Heading";
import SchemaTabs from "@theme/SchemaTabs";
import TabItem from "@theme/TabItem";
import Export from "@theme/ApiExplorer/Export";

The Software Templates API lets you inspect templates and installed actions,
run templates, and monitor tasks. Endpoints are grouped by functionality below.

All paths are relative to the Scaffolder backend base URL, which is typically
your `backend.baseUrl` plus `/api/scaffolder`. For example, the actions endpoint
is `http://localhost:7007/api/scaffolder/v2/actions` during local development.

**HTTP: Bearer Auth**

                Security Scheme Type:
               | 
                http

                HTTP Authorization Scheme:
               | 
                bearer

                Bearer format:
               | 
                JWT

    License

    Apache-2.0
