import{j as e}from"./iframe-D67aw3Li.js";import{C as t}from"./CodeSnippet-DjX5uC5M.js";import{I as o}from"./InfoCard-DK187czu.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Beq-tiRf.js";import"./CardContent-DDTtJBSj.js";import"./ErrorBoundary-BxTF66zO.js";import"./ErrorPanel-BHASRoRp.js";import"./WarningPanel-CHyNQcKz.js";import"./ExpandMore-Cx2klFiA.js";import"./AccordionDetails-klz8Z1WS.js";import"./index-B9sM2jn7.js";import"./Collapse-iCLwEZZG.js";import"./MarkdownContent-BhhgRL0k.js";import"./makeStyles-D2lcYxEk.js";import"./Grid-hHCin1Bi.js";import"./List-B5D3lpjQ.js";import"./ListContext-DPKYQhNC.js";import"./ListItem-DF9MjJ6l.js";import"./ListItemText-xKQQ3MD0.js";import"./CopyTextButton-BVKEhuJR.js";import"./useCopyToClipboard-Cd35eb5Q.js";import"./useMountedState-Cuu9MA2f.js";import"./Tooltip-xYzZAfiK.js";import"./useObjectRef-e7rBfUPJ.js";import"./useOverlayTriggerState-CdMOrDkW.js";import"./utils-DRb9aJws.js";import"./useFocusRing-BMSgxXCE.js";import"./number-avcteVDp.js";import"./I18nProvider-DlK0tiUW.js";import"./useControlledState-BNnTBjpA.js";import"./useTooltipTriggerState-CZGdV1pv.js";import"./animation-D5KMiVyx.js";import"./useHover-DovdLoWK.js";import"./ButtonIcon-DXJZ3XYA.js";import"./Button-BsVE6sId.js";import"./Label-BtNbF6bG.js";import"./Hidden-BjsKWBoL.js";import"./useLabel-D_59008U.js";import"./useLabels-DEnQVAHq.js";import"./useButton-rI54whem.js";import"./usePress-BZW3N-l3.js";import"./textSelection-CW86P7W5.js";import"./getMetaValue-Dx0ybEQ7.js";import"./index-Bc2jwloZ.js";import"./LinkButton-Zr3zFcTW.js";import"./Link-CPadkgF-.js";import"./lodash-BvWCsFeg.js";import"./useApp-2ogZLnun.js";import"./index-BtXVHX1Z.js";import"./useAnalytics-vSj24vIb.js";import"./Button-BngjxSmQ.js";import"./CardHeader-CcjtkUfY.js";import"./Divider-BpffCLlN.js";import"./CardActions-BqeQM0Ms.js";import"./BottomLink-BWC_gEVZ.js";import"./ArrowForward-CZAmb6EW.js";import"./Box-Dfcnqe3A.js";import"./styled-DMQ-XtRI.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
const world = "World";

const greet = person => greeting + " " + person + "!";

greet(world);
`,d=`const greeting: string = "Hello";
const world: string = "World";

const greet = (person: string): string => greeting + " " + person + "!";

greet(world);
`,c=`greeting = "Hello"
world = "World"

def greet(person):
    return f"{greeting} {person}!"

greet(world)
`,i=()=>e.jsx(o,{title:"JavaScript example",children:e.jsx(t,{text:"const hello = 'World';",language:"javascript"})}),s=()=>e.jsx(o,{title:"JavaScript multi-line example",children:e.jsx(t,{text:r,language:"javascript"})}),a=()=>e.jsx(o,{title:"Show line numbers",children:e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0})}),n=()=>e.jsxs(o,{title:"Overflow",children:[e.jsx("div",{style:l,children:e.jsx(t,{text:r,language:"javascript"})}),e.jsx("div",{style:l,children:e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0})})]}),p=()=>e.jsxs(o,{title:"Multiple languages",children:[e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0}),e.jsx(t,{text:d,language:"typescript",showLineNumbers:!0}),e.jsx(t,{text:c,language:"python",showLineNumbers:!0})]}),m=()=>e.jsx(o,{title:"Copy Code",children:e.jsx(t,{text:r,language:"javascript",showCopyCodeButton:!0})});i.__docgenInfo={description:"",methods:[],displayName:"Default"};s.__docgenInfo={description:"",methods:[],displayName:"MultipleLines"};a.__docgenInfo={description:"",methods:[],displayName:"LineNumbers"};n.__docgenInfo={description:"",methods:[],displayName:"Overflow"};p.__docgenInfo={description:"",methods:[],displayName:"Languages"};m.__docgenInfo={description:"",methods:[],displayName:"CopyCode"};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => <InfoCard title="JavaScript example">
    <CodeSnippet text="const hello = 'World';" language="javascript" />
  </InfoCard>`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => <InfoCard title="JavaScript multi-line example">
    <CodeSnippet text={JAVASCRIPT} language="javascript" />
  </InfoCard>`,...s.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => <InfoCard title="Show line numbers">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
  </InfoCard>`,...a.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => <InfoCard title="Overflow">
    <div style={containerStyle}>
      <CodeSnippet text={JAVASCRIPT} language="javascript" />
    </div>
    <div style={containerStyle}>
      <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
    </div>
  </InfoCard>`,...n.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => <InfoCard title="Multiple languages">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
    <CodeSnippet text={TYPESCRIPT} language="typescript" showLineNumbers />
    <CodeSnippet text={PYTHON} language="python" showLineNumbers />
  </InfoCard>`,...p.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => <InfoCard title="Copy Code">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showCopyCodeButton />
  </InfoCard>`,...m.parameters?.docs?.source}}};const he=["Default","MultipleLines","LineNumbers","Overflow","Languages","CopyCode"];export{m as CopyCode,i as Default,p as Languages,a as LineNumbers,s as MultipleLines,n as Overflow,he as __namedExportsOrder,fe as default};
