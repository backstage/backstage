import{j as e}from"./iframe-CkqJZGvY.js";import{C as t}from"./CodeSnippet-BYfnnkgX.js";import{I as o}from"./InfoCard-1QfCsMcy.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Cz2ax-aX.js";import"./CardContent-YX-0dk2h.js";import"./ErrorBoundary-CVceQsXB.js";import"./ErrorPanel-BKZcUKQ7.js";import"./WarningPanel-CzY8ZrXq.js";import"./ExpandMore-AYX39127.js";import"./AccordionDetails-BqM02Gdl.js";import"./index-B9sM2jn7.js";import"./Collapse-QrOqQTxg.js";import"./MarkdownContent-DUIFhslO.js";import"./makeStyles-Ckyf9SQk.js";import"./Grid-DEmIhedq.js";import"./List-BqXguQr2.js";import"./ListContext-CK9Y5H2g.js";import"./ListItem-r477JF0J.js";import"./ListItemText-BeF2RNwR.js";import"./CopyTextButton-DhBsvU0p.js";import"./useCopyToClipboard-vC9IvXzN.js";import"./useMountedState-kjtWNSL_.js";import"./Tooltip-CH2hukdY.js";import"./useObjectRef-CMKNLBoL.js";import"./useOverlayTriggerState-3pawF-pw.js";import"./utils-DsH8sGvN.js";import"./useFocusRing-COlkqzqE.js";import"./number-CPKoIq1q.js";import"./I18nProvider-Blwe62IV.js";import"./useControlledState-D_trVoOQ.js";import"./useTooltipTriggerState-BlLcKhxy.js";import"./animation-QU6G0sI5.js";import"./useHover-DOe1KWLZ.js";import"./ButtonIcon-gWyKpNSX.js";import"./Button-CElmwNXe.js";import"./Label-CbgCh6zL.js";import"./Hidden-QgXhmrcT.js";import"./useLabel-D72IU8Oa.js";import"./useLabels-UsdVi2gA.js";import"./useButton-D06NGhRx.js";import"./usePress-XtvZkc-t.js";import"./textSelection-DngYF2qq.js";import"./getMetaValue-D9X3JnCC.js";import"./index-FsecefJZ.js";import"./LinkButton-BqVSEHef.js";import"./Link-BWrr9tCW.js";import"./lodash-CIjNhBDi.js";import"./useApp-D3xTIluV.js";import"./index-Du8qmEem.js";import"./useAnalytics-BcWil2qg.js";import"./Button-B-RLS5sQ.js";import"./CardHeader-BtqpIbk7.js";import"./Divider-Dfwe18Ap.js";import"./CardActions-BltTZkl1.js";import"./BottomLink-CmBv7ulF.js";import"./ArrowForward-B7RKP6xw.js";import"./Box-D09ahxGp.js";import"./styled-CaK7pcxh.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
