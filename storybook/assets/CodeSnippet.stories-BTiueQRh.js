import{j as e}from"./iframe-Cwfxd84X.js";import{C as t}from"./CodeSnippet-CMnuIjA3.js";import{I as o}from"./InfoCard-AJfD64wP.js";import"./preload-helper-PPVm8Dsz.js";import"./index-6cxpfgv_.js";import"./CardContent-B1e8aQgx.js";import"./ErrorBoundary-B1NMqDa8.js";import"./ErrorPanel-B3pFG05x.js";import"./WarningPanel-DAJq8Kr3.js";import"./ExpandMore-Syd5RNAY.js";import"./AccordionDetails-CutM3I21.js";import"./index-B9sM2jn7.js";import"./Collapse-BZcZ0yi1.js";import"./MarkdownContent-DsIn03Gt.js";import"./makeStyles-heFLZb9Z.js";import"./Grid-Tal3aHRY.js";import"./List-BN9zBdpb.js";import"./ListContext-CrAEKFTD.js";import"./ListItem-B6mz3t8F.js";import"./ListItemText-DYwcmzhk.js";import"./CopyTextButton-DmICEGOi.js";import"./useCopyToClipboard-CJjX73VT.js";import"./useMountedState-f56gc2L3.js";import"./Tooltip-D_Oxbhv3.js";import"./useObjectRef-wLxJ2QXz.js";import"./useOverlayTriggerState-CXPfc1r7.js";import"./utils--IbwqUh5.js";import"./filterDOMProps-SqVBlljH.js";import"./openLink-obHgafK9.js";import"./number-Tu81gHvr.js";import"./I18nProvider-Cduov8vt.js";import"./useFocusRing-ct1I2PsY.js";import"./useControlledState-RoRNj7bX.js";import"./useTooltipTriggerState-BopCvH04.js";import"./animation-Cdt7aqR1.js";import"./useHover-F-Zqyvov.js";import"./ButtonIcon-GGvE72QW.js";import"./Button-BJbeLPXM.js";import"./Label-D9bWv_1J.js";import"./Hidden-iRYWaPAD.js";import"./useLabel-CJ4begaz.js";import"./useLabels-BLdhqOvE.js";import"./useButton-BUyGh08D.js";import"./usePress-DZmoTjM5.js";import"./textSelection-BOr35R6k.js";import"./getMetaValue-Ct4QwshI.js";import"./index-BKyn4E7X.js";import"./LinkButton-wGtJZLzd.js";import"./Link-BCak0Yc7.js";import"./lodash-Bi5wsHix.js";import"./useApp-BsOQS6si.js";import"./index-BCaTiDMj.js";import"./useAnalytics-CD6d48-M.js";import"./Button-B8Naho2X.js";import"./CardHeader-DXWHlG6_.js";import"./Separator-QIPXUYUa.js";import"./Separator-Bwr_A25U.js";import"./CollectionBuilder-FQYItfpx.js";import"./CardActions-BOTairnC.js";import"./BottomLink-0YZJj2nT.js";import"./ArrowForward-DrFzKIhA.js";import"./Box-B4DgKTqG.js";import"./styled-Ddr5tRTd.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
  </InfoCard>`,...m.parameters?.docs?.source}}};const we=["Default","MultipleLines","LineNumbers","Overflow","Languages","CopyCode"];export{m as CopyCode,i as Default,n as Languages,a as LineNumbers,s as MultipleLines,p as Overflow,we as __namedExportsOrder,Ie as default};
