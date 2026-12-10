import{j as e}from"./iframe-Xqj5exDl.js";import{C as t}from"./CodeSnippet-CUSSb3vC.js";import{I as o}from"./InfoCard-BhIX-bFo.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CNiz3oPz.js";import"./CardContent-Dl2GwEzY.js";import"./ErrorBoundary-chv3gkCO.js";import"./ErrorPanel-DVbWEfaV.js";import"./WarningPanel-D86e0cXw.js";import"./ExpandMore-CURBQT9V.js";import"./AccordionDetails-DaKVUoBU.js";import"./index-B9sM2jn7.js";import"./Collapse-BbnRn2iy.js";import"./MarkdownContent-hYntZexJ.js";import"./makeStyles-CtoWRnlV.js";import"./Grid-Hy0dlM_k.js";import"./List-AeFJC1k5.js";import"./ListContext-No5w5Upa.js";import"./ListItem-D-cz_zQ3.js";import"./ListItemText-TOv-8r0i.js";import"./CopyTextButton-BSlPYbbq.js";import"./useCopyToClipboard-W-_18fRO.js";import"./useMountedState-BqZrT9v7.js";import"./Tooltip-B5k80kIv.js";import"./useObjectRef-Bhc-SuuZ.js";import"./useOverlayTriggerState-Ros1DVS5.js";import"./utils-aMtN-DCR.js";import"./useFocusRing-Cvkhu5_n.js";import"./number-DRbb1YGk.js";import"./I18nProvider-DHf_0bRa.js";import"./useControlledState-GUtw7vz7.js";import"./useTooltipTriggerState-NI4cQ-6o.js";import"./animation-C-MYs_Sl.js";import"./useHover-Dd2UVNmq.js";import"./ButtonIcon-B2jpavF-.js";import"./Button-BHNIYcYh.js";import"./Label-C-tcBRit.js";import"./Hidden-Rzz-Q1wq.js";import"./useLabel-sgdGvkTj.js";import"./useLabels-Cewbn2iM.js";import"./useButton-CBdXi3VR.js";import"./usePress-ekQIpkPe.js";import"./textSelection-BqDlJln0.js";import"./getMetaValue-ymXTSrnr.js";import"./index-Emym6ZCg.js";import"./LinkButton-PY9dnp5u.js";import"./Link-PMSAwojS.js";import"./lodash-aPqeqUtF.js";import"./useApp-DWMOCidb.js";import"./index-DVwbtEVk.js";import"./useAnalytics-C9KFNZue.js";import"./Button-D19M-Rhr.js";import"./CardHeader-VEV3efjX.js";import"./Divider-By_ab9YC.js";import"./CardActions-BVSaqiRb.js";import"./BottomLink-DcM2RsR9.js";import"./ArrowForward-CNhzENij.js";import"./Box-DuWJwARr.js";import"./styled-CiAGlbhE.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
