import{j as e}from"./iframe-CKNy6aGM.js";import{C as t}from"./CodeSnippet-4U4SxidM.js";import{I as o}from"./InfoCard-DVBmYOFi.js";import"./preload-helper-PPVm8Dsz.js";import"./index-q9RLiVQs.js";import"./CardContent-C5N7WtvM.js";import"./ErrorBoundary-DoBAtPmV.js";import"./ErrorPanel-D_QPsZTn.js";import"./WarningPanel-BMeZCEyR.js";import"./ExpandMore-Bn0QkU7i.js";import"./AccordionDetails-BQiNunNn.js";import"./index-B9sM2jn7.js";import"./Collapse-C7R5nXaZ.js";import"./MarkdownContent-BblpFUBw.js";import"./makeStyles-OwkiU48H.js";import"./Grid-BaiVd4J7.js";import"./List-CAv-1PVv.js";import"./ListContext-DIaBVsFu.js";import"./ListItem-DuIMaJBb.js";import"./ListItemText-DHl1YSy8.js";import"./CopyTextButton-_mpVENTc.js";import"./useCopyToClipboard-DZpwo60b.js";import"./useMountedState-BRcIvuN1.js";import"./Tooltip-b7os_yT4.js";import"./useObjectRef-C-5JtxzV.js";import"./useOverlayTriggerState-BI-JEyUk.js";import"./utils-75NEmdQi.js";import"./useFocusRing-cyKP6M4h.js";import"./number-xzsMVIgj.js";import"./I18nProvider-BUyGKFuJ.js";import"./useControlledState-BcsFVVkk.js";import"./useTooltipTriggerState-AzEbcS4K.js";import"./animation-x0RlwI42.js";import"./useHover-DdHbntX2.js";import"./ButtonIcon-DTlsDoBO.js";import"./Button-C38E5Xw8.js";import"./Label-Bc9gNGTW.js";import"./Hidden-COjCjqpM.js";import"./useLabel-CWVEEvCP.js";import"./useLabels-D8Tot-nq.js";import"./useButton-z3jC2Er-.js";import"./usePress-CZB9NiP0.js";import"./textSelection-BmWFCMoV.js";import"./getMetaValue-J7iAOG7w.js";import"./index-BNvWvIs0.js";import"./LinkButton-BFNbiwWE.js";import"./Link-CH6vZLv9.js";import"./lodash-D4KiLM9j.js";import"./useApp-BwwL18vP.js";import"./index-DF_PWSq3.js";import"./useAnalytics-CF9KG59I.js";import"./Button-BA9SHTnZ.js";import"./CardHeader-B9jXTzKB.js";import"./Divider-ZiLG2D7b.js";import"./CardActions-wMxXSp_d.js";import"./BottomLink-BBrCdMtb.js";import"./ArrowForward-SFSu_B2T.js";import"./Box-n9X10Iws.js";import"./styled-BvP5Uw3j.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
