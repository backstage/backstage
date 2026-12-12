> For the complete documentation index, see [llms.txt](/llms.txt)

# Built-in data refs

> Configuring or overriding built-in extension data references

To have a better understanding of extension data references please read [the corresponding architecture section](https://backstage.io/docs/frontend-system/architecture/extensions.md#extension-data) first.

## Built-in extension data references

Data references help to define the inputs and outputs of an extension. A data ref is uniquely identified through its `id`. Through the data ref, strong typing is enforced for the input/output of the extension.

### `reactElement`

|         id          |     type      |
| :-----------------: | :-----------: |
| `core.reactElement` | `JSX.Element` |

The `reactElement` data reference can be used for defining the extension input/output of React elements. Example usage could be something like this:

```tsx
import {
  createExtension,
  coreExtensionData,
} from '@backstage/frontend-plugin-api';

const examplePage = createExtension({
  name: 'example',
  output: [coreExtensionData.reactElement],
  factor() {
    return [coreExtensionData.reactElement(<h1>Example</h1>)];
  },
});
```

### `title`

|      id      |   type   |
| :----------: | :------: |
| `core.title` | `string` |

The `title` data reference can be used for defining the extension input/output of string titles.

### `icon`

|     id      |     type      |
| :---------: | :-----------: |
| `core.icon` | `IconElement` |

The `icon` data reference can be used for defining the extension input/output of icon elements. The type is `IconElement` (`JSX.Element | null`) from `@backstage/frontend-plugin-api`. Icons should be exactly 24x24 pixels in size.

### `routePath`

|         id          |   type   |
| :-----------------: | :------: |
| `core.routing.path` | `string` |

The `routePath` data reference can be used for defining the extension input/output of string paths.

### `routeRef`

|         id         |    type    |
| :----------------: | :--------: |
| `core.routing.ref` | `RouteRef` |

The `routeRef` data reference can be used for defining the extension input/output of route references.

### Other data references

There are other data refs in the frontend system you might stumble upon while building your plugin. Most of them were created for use cases inside the core of the system, but they can be used also in your plugin.
