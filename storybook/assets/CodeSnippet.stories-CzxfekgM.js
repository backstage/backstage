import{j as e}from"./iframe-DIzYURGG.js";import{C as t}from"./CodeSnippet-9zmuiD81.js";import{I as o}from"./InfoCard-BfWBra4h.js";import"./preload-helper-PPVm8Dsz.js";import"./index-SHrBS6G2.js";import"./CardContent-BR8S0tuE.js";import"./ErrorBoundary-KTGl46Ge.js";import"./ErrorPanel-DGBjDwSo.js";import"./WarningPanel-cKD2mwPh.js";import"./ExpandMore-Cw-19uOg.js";import"./AccordionDetails-CzZfX4Pz.js";import"./index-B9sM2jn7.js";import"./Collapse-Ldt6Vikz.js";import"./MarkdownContent-WIFrtz_E.js";import"./makeStyles-BiGiiSgg.js";import"./Grid-BwVJYRoQ.js";import"./List-Ch2re-IP.js";import"./ListContext-DYqVr-31.js";import"./ListItem-5lStQ7xs.js";import"./ListItemText-CKyrCMq2.js";import"./CopyTextButton-BgEdrAUC.js";import"./useCopyToClipboard-O4gBHK2e.js";import"./useMountedState-dwi_6SIA.js";import"./Tooltip-BHM6Tfn6.js";import"./useObjectRef-FSePOMhg.js";import"./useOverlayTriggerState-CnFofK7I.js";import"./utils-FgNK-sm7.js";import"./useFocusRing-TBIsaLVv.js";import"./number-DUPvdnAc.js";import"./I18nProvider-qljaVBei.js";import"./useControlledState-CV0D2RHG.js";import"./useTooltipTriggerState-v6SagDyi.js";import"./animation-1Eru09Ur.js";import"./useHover-D7PZX99R.js";import"./ButtonIcon-CfB9Gsdc.js";import"./Button-DrjIzIEp.js";import"./Label-Ctqo5m3A.js";import"./Hidden-GK-Rjt_t.js";import"./useLabel-DdQ5fd5f.js";import"./useLabels-QXAi95_M.js";import"./useButton-BWF_qycm.js";import"./usePress-CRR8KUrm.js";import"./textSelection-E3H70AVl.js";import"./getMetaValue-Bwz7Cfv8.js";import"./index-Sc6YPwut.js";import"./LinkButton-Bk9muIe7.js";import"./Link-DqXWClhA.js";import"./lodash-CT00A4ZK.js";import"./useApp-RRidHd7x.js";import"./index-CZvxqxY-.js";import"./useAnalytics-RU_0cBLZ.js";import"./Button-DsDL229z.js";import"./CardHeader-D8r0PD6s.js";import"./Divider-DNmu3dZ6.js";import"./CardActions-8iVgbStr.js";import"./BottomLink-BJXC8Ue7.js";import"./ArrowForward-Ug25gMJx.js";import"./Box-Dd3D3vOV.js";import"./styled-0Z99DvJM.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
