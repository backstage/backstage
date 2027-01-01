import{j as e}from"./iframe-BQijJ9-k.js";import{C as t}from"./CodeSnippet-Cdb2UCks.js";import{I as o}from"./InfoCard-lXA99ArD.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CvFFMRh9.js";import"./CardContent-BMbMjZw7.js";import"./ErrorBoundary-CCXbV0uc.js";import"./ErrorPanel-C1pX7f56.js";import"./WarningPanel-CgvQqwWg.js";import"./ExpandMore-BbL192HE.js";import"./AccordionDetails-CODYMYrJ.js";import"./index-B9sM2jn7.js";import"./Collapse-B7StDv95.js";import"./MarkdownContent--ZsQtS5d.js";import"./makeStyles-DgpXs66I.js";import"./Grid-BOljSSdQ.js";import"./List-5KRpfBsF.js";import"./ListContext-ClDIjyPj.js";import"./ListItem-BdpzqnY0.js";import"./ListItemText-DZYFWinm.js";import"./CopyTextButton-Yob3ro56.js";import"./useCopyToClipboard-F-KOalkA.js";import"./index-3JNlK7vR.js";import"./useMountedState-C9b_TujA.js";import"./Tooltip-BJSBYaxn.js";import"./useObjectRef-Bj0NYKXY.js";import"./useOverlayTriggerState-CEidx8x4.js";import"./utils-yf_V4vf2.js";import"./filterDOMProps-CGFj5bSJ.js";import"./openLink-DedvWc5P.js";import"./number-DYNl-le8.js";import"./I18nProvider-CFeBLniN.js";import"./useFocusRing-64vOhNoL.js";import"./useControlledState-Bk2X0dYt.js";import"./useTooltipTriggerState-CFQeZpfS.js";import"./animation-rAb3qa-p.js";import"./useHover-BOfuEraN.js";import"./ButtonIcon-Boczx9LZ.js";import"./Button-lyXAZNqR.js";import"./Label-R4P5q3yg.js";import"./Hidden-94En2gfb.js";import"./useLabel-DTcPSjUS.js";import"./useLabels-DmcuRGG6.js";import"./useButton-CbhGrxtC.js";import"./usePress-DQAdJR8p.js";import"./textSelection-C-JZZyz_.js";import"./getMetaValue-yeooMvCv.js";import"./index-BXTg2Gdz.js";import"./LinkButton-BKnIBEdQ.js";import"./Link-Dik6rLBh.js";import"./lodash-Df_iZ0BT.js";import"./useApp-gBt0nKQY.js";import"./index-DC4ICdv5.js";import"./useAnalytics-Cr5q_2hM.js";import"./Button-pW060Brm.js";import"./CardHeader-DoqCDorQ.js";import"./Separator-CSj5VoFm.js";import"./Separator-7rOiMtGd.js";import"./CollectionBuilder-DPAV4WLi.js";import"./CardActions-CpmVOpdE.js";import"./BottomLink-qcotf5v-.js";import"./ArrowForward-DOxliH_o.js";import"./Box-Dh2v2kXe.js";import"./styled-C7J0UE1m.js";const we={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
  </InfoCard>`,...m.parameters?.docs?.source}}};const ye=["Default","MultipleLines","LineNumbers","Overflow","Languages","CopyCode"];export{m as CopyCode,i as Default,n as Languages,a as LineNumbers,s as MultipleLines,p as Overflow,ye as __namedExportsOrder,we as default};
