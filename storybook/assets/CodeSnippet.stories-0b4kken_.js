import{j as e}from"./iframe-lfC7jl7C.js";import{C as t}from"./CodeSnippet-BCVk_x6i.js";import{I as o}from"./InfoCard-BMx-mcke.js";import"./preload-helper-PPVm8Dsz.js";import"./index-PunHDeM8.js";import"./CardContent-Bryj8kGn.js";import"./ErrorBoundary-DWsx4ZFs.js";import"./ErrorPanel-ZGWO2E6L.js";import"./WarningPanel-C4aHMYrX.js";import"./ExpandMore-BUBicLUS.js";import"./AccordionDetails-Ba8vQK03.js";import"./index-B9sM2jn7.js";import"./Collapse-hHcdJSVt.js";import"./MarkdownContent-DBjUXgWV.js";import"./makeStyles-Bgh-0x3-.js";import"./Grid-Cm1tal2q.js";import"./List-C8UpW5u0.js";import"./ListContext-B9QR-Z3k.js";import"./ListItem-1cBYsync.js";import"./ListItemText-gZ03Knhv.js";import"./CopyTextButton-F2mQ-rde.js";import"./useCopyToClipboard-8tIjWWcv.js";import"./useMountedState-TbjaU7Dy.js";import"./Tooltip-BlHZn4v8.js";import"./useObjectRef-BiwgDkDQ.js";import"./useOverlayTriggerState-BoXdZB7P.js";import"./utils-C8LdJ9dx.js";import"./filterDOMProps-48ztgx5K.js";import"./number-MtohhvIB.js";import"./I18nProvider-DLFDxFCu.js";import"./useFocusRing-DLd5cX_d.js";import"./useControlledState-DeK50EMv.js";import"./useTooltipTriggerState-Cd4K4yjL.js";import"./animation-B6vZXyhB.js";import"./useHover-B68UpH1p.js";import"./ButtonIcon-mb-9-maH.js";import"./Button-LFv3qPK7.js";import"./Label-DB7UZ7a6.js";import"./Hidden-BHmxfTe0.js";import"./useLabel-DrYRmrvF.js";import"./useLabels-CDykKoxK.js";import"./useButton-CNKPO-Zn.js";import"./usePress-Btf4AdIT.js";import"./textSelection-BKp8C0kn.js";import"./getMetaValue-BGAt79xR.js";import"./index-BQfQN3U6.js";import"./LinkButton-DALXKKCp.js";import"./Link-CqKVhv17.js";import"./lodash-DqeHHF7v.js";import"./useApp-VuBtZjyr.js";import"./index-DlmPeFV2.js";import"./useAnalytics-DZbBlTdd.js";import"./Button-CaQy1Gzc.js";import"./CardHeader-1KkAdMk2.js";import"./Separator-D1cPKYzd.js";import"./Separator-gYBzolLz.js";import"./CollectionBuilder-B2EPxfRu.js";import"./CardActions-B2Oqmrkz.js";import"./BottomLink-Dx1jAwrx.js";import"./ArrowForward-BdDglHsW.js";import"./Box-CwMru1Pq.js";import"./styled-aB_792MA.js";const ve={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
`,i=()=>e.jsx(o,{title:"JavaScript example",children:e.jsx(t,{text:"const hello = 'World';",language:"javascript"})}),s=()=>e.jsx(o,{title:"JavaScript multi-line example",children:e.jsx(t,{text:r,language:"javascript"})}),a=()=>e.jsx(o,{title:"Show line numbers",children:e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0})}),p=()=>e.jsxs(o,{title:"Overflow",children:[e.jsx("div",{style:l,children:e.jsx(t,{text:r,language:"javascript"})}),e.jsx("div",{style:l,children:e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0})})]}),n=()=>e.jsxs(o,{title:"Multiple languages",children:[e.jsx(t,{text:r,language:"javascript",showLineNumbers:!0}),e.jsx(t,{text:d,language:"typescript",showLineNumbers:!0}),e.jsx(t,{text:c,language:"python",showLineNumbers:!0})]}),m=()=>e.jsx(o,{title:"Copy Code",children:e.jsx(t,{text:r,language:"javascript",showCopyCodeButton:!0})});i.__docgenInfo={description:"",methods:[],displayName:"Default"};s.__docgenInfo={description:"",methods:[],displayName:"MultipleLines"};a.__docgenInfo={description:"",methods:[],displayName:"LineNumbers"};p.__docgenInfo={description:"",methods:[],displayName:"Overflow"};n.__docgenInfo={description:"",methods:[],displayName:"Languages"};m.__docgenInfo={description:"",methods:[],displayName:"CopyCode"};i.parameters={...i.parameters,docs:{...i.parameters?.docs,source:{originalSource:`() => <InfoCard title="JavaScript example">
    <CodeSnippet text="const hello = 'World';" language="javascript" />
  </InfoCard>`,...i.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`() => <InfoCard title="JavaScript multi-line example">
    <CodeSnippet text={JAVASCRIPT} language="javascript" />
  </InfoCard>`,...s.parameters?.docs?.source}}};a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:`() => <InfoCard title="Show line numbers">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
  </InfoCard>`,...a.parameters?.docs?.source}}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`() => <InfoCard title="Overflow">
    <div style={containerStyle}>
      <CodeSnippet text={JAVASCRIPT} language="javascript" />
    </div>
    <div style={containerStyle}>
      <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
    </div>
  </InfoCard>`,...p.parameters?.docs?.source}}};n.parameters={...n.parameters,docs:{...n.parameters?.docs,source:{originalSource:`() => <InfoCard title="Multiple languages">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showLineNumbers />
    <CodeSnippet text={TYPESCRIPT} language="typescript" showLineNumbers />
    <CodeSnippet text={PYTHON} language="python" showLineNumbers />
  </InfoCard>`,...n.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`() => <InfoCard title="Copy Code">
    <CodeSnippet text={JAVASCRIPT} language="javascript" showCopyCodeButton />
  </InfoCard>`,...m.parameters?.docs?.source}}};const Ie=["Default","MultipleLines","LineNumbers","Overflow","Languages","CopyCode"];export{m as CopyCode,i as Default,n as Languages,a as LineNumbers,s as MultipleLines,p as Overflow,Ie as __namedExportsOrder,ve as default};
