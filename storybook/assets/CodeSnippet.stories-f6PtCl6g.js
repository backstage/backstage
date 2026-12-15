import{j as e}from"./iframe-CPGc5Cov.js";import{C as t}from"./CodeSnippet-Bj6EfUO_.js";import{I as o}from"./InfoCard-D1nhGtB_.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DcnxARbu.js";import"./CardContent-Clkbyuu3.js";import"./ErrorBoundary-Dpmrw1vy.js";import"./ErrorPanel-CpV_0Jwx.js";import"./WarningPanel-CKZOsNsk.js";import"./ExpandMore-CsZlzj_B.js";import"./AccordionDetails-zHKaoi-Y.js";import"./index-B9sM2jn7.js";import"./Collapse-B6h-lwHP.js";import"./MarkdownContent-_Yf_bJMf.js";import"./makeStyles-D6pOHXLO.js";import"./Grid-CmE2cnh-.js";import"./List-BGgL5jUV.js";import"./ListContext-B3DQhKkH.js";import"./ListItem-Bn_ZkxsB.js";import"./ListItemText-DFsyI8Bu.js";import"./CopyTextButton-C5k090t5.js";import"./useCopyToClipboard-C7uc4FzS.js";import"./useMountedState-C0z-VkcE.js";import"./Tooltip-D_iTkynv.js";import"./useObjectRef-C7k0GMx_.js";import"./useOverlayTriggerState-eIPn88oD.js";import"./utils-CowOA-JB.js";import"./filterDOMProps-Biidl7th.js";import"./number-CqkbLDPU.js";import"./I18nProvider-BGQ68X8s.js";import"./useFocusRing-C4k90H3m.js";import"./useControlledState-DC0w6E4y.js";import"./useTooltipTriggerState-Bf_5wIVF.js";import"./animation-Bm_SpAgI.js";import"./useHover-YFf1pBw4.js";import"./ButtonIcon-BEIw2wAO.js";import"./Button-CnJIKVWN.js";import"./Label-DAKYW3Pc.js";import"./Hidden-EVfg7Vhi.js";import"./useLabel-D_gu7v2A.js";import"./useLabels-HTPtnWFp.js";import"./useButton-DtZzE1sH.js";import"./usePress-Dlg-BLqR.js";import"./textSelection-C5fT5kYh.js";import"./getMetaValue-C7D8BktZ.js";import"./index-C7-e1D12.js";import"./LinkButton-frHhYL85.js";import"./Link-p538hveB.js";import"./lodash-CN_hy5Ts.js";import"./useApp-SsXk2qU3.js";import"./index-CbWSMsk3.js";import"./useAnalytics-CW-c82BR.js";import"./Button-DSi0Yac8.js";import"./CardHeader-DjbCPIYg.js";import"./Separator-BVfYYXp_.js";import"./Separator-B0JTLeYW.js";import"./CollectionBuilder-B5xMLjBC.js";import"./CardActions-lItrepb7.js";import"./BottomLink-CCxMA0Wx.js";import"./ArrowForward-CZ6cJH7o.js";import"./Box-BqhNiprs.js";import"./styled-B_rrHifq.js";const ve={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
