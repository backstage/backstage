import{j as e}from"./iframe-D_DdQ-Pr.js";import{C as t}from"./CodeSnippet-DAnVmIhl.js";import{I as o}from"./InfoCard-B5uEc0Sb.js";import"./preload-helper-PPVm8Dsz.js";import"./index-uWLZnRJJ.js";import"./CardContent-Bj1t5E1C.js";import"./ErrorBoundary-DPX6w81j.js";import"./ErrorPanel-hP5XaGtF.js";import"./WarningPanel-BQq7HZRe.js";import"./ExpandMore-Cag5Wnit.js";import"./AccordionDetails-Bs5hebDG.js";import"./index-B9sM2jn7.js";import"./Collapse-JP41IJDt.js";import"./MarkdownContent-BUKhgXFU.js";import"./makeStyles-B6ick5vl.js";import"./Grid-BMG7krsW.js";import"./List-BBuQ1tbI.js";import"./ListContext-FB2xCtc1.js";import"./ListItem-h9EiUaQb.js";import"./ListItemText-8tOnYIPN.js";import"./CopyTextButton-DJTfMPHD.js";import"./useCopyToClipboard-2wYmDGlW.js";import"./useMountedState-DvmiVw_i.js";import"./Tooltip-BYE4KTvv.js";import"./useObjectRef-CNuQfHH9.js";import"./useOverlayTriggerState-B6Fu3u8D.js";import"./utils-BMKRX00a.js";import"./useFocusRing-BihVy0GW.js";import"./number-Dxdf4kZ8.js";import"./I18nProvider-BHUdWG_M.js";import"./useControlledState-DOQYsutZ.js";import"./useTooltipTriggerState-ClDNNtCJ.js";import"./animation-DxQDsEW-.js";import"./useHover-mF-a0KQE.js";import"./ButtonIcon-pPxG3cxI.js";import"./Button-UbIkb40J.js";import"./Label-KB4_Joi_.js";import"./Hidden-BHujS8Kb.js";import"./useLabel-CVrJsnoU.js";import"./useLabels-CKbGNRe4.js";import"./useButton-DfYloWzG.js";import"./usePress-AR6hBwjL.js";import"./textSelection-BlZwlp1w.js";import"./getMetaValue-CEUpHiok.js";import"./index-D9SZbuyE.js";import"./LinkButton-ChjTbgS-.js";import"./Link-DL80Vzkj.js";import"./lodash-BeFoz0Oe.js";import"./useApp-eQom_P2I.js";import"./index-DSy8NTW0.js";import"./useAnalytics-CSUpMkEK.js";import"./Button-BNW6vVWw.js";import"./CardHeader-BTk_VBRH.js";import"./Divider-DQXXmJw0.js";import"./CardActions-CMxKuuJU.js";import"./BottomLink-Pznd_dZg.js";import"./ArrowForward-78g0yWYt.js";import"./Box-BSUpF-_n.js";import"./styled-CpthwMAl.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
