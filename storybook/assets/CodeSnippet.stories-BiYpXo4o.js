import{j as e}from"./iframe-DrKxG0dR.js";import{C as t}from"./CodeSnippet-CiQDSl0t.js";import{I as o}from"./InfoCard-CmXwfv0A.js";import"./preload-helper-PPVm8Dsz.js";import"./index-0hbZtHfD.js";import"./CardContent-CoEtHacS.js";import"./ErrorBoundary-DW3JOGpH.js";import"./ErrorPanel-rCKnKyob.js";import"./WarningPanel-Bb4XY-SB.js";import"./ExpandMore-CPrulD8Q.js";import"./AccordionDetails-SuWzBydr.js";import"./index-B9sM2jn7.js";import"./Collapse-BhFf-hTn.js";import"./MarkdownContent-DNa9iYI2.js";import"./makeStyles-DhuPBfE9.js";import"./Grid-DsVkw9lL.js";import"./List-DZfd2Fqr.js";import"./ListContext-FBiAvLq8.js";import"./ListItem-CRUpv0TW.js";import"./ListItemText-DIVfwSMG.js";import"./CopyTextButton-CM2JmQb7.js";import"./useCopyToClipboard-BjVc5fX9.js";import"./useMountedState-CaWlJeoE.js";import"./Tooltip-DVoZGZL4.js";import"./useObjectRef-BNJU1xb9.js";import"./useOverlayTriggerState-B1eRoG9l.js";import"./utils-BUwAp83u.js";import"./useFocusRing-C3NXMVZ4.js";import"./number-C8SvZ_4j.js";import"./I18nProvider-CdJl1RNs.js";import"./useControlledState-Dgwihqcq.js";import"./useTooltipTriggerState-mnpHL3xD.js";import"./animation-BztxHqu0.js";import"./useHover-CX-PYKQV.js";import"./ButtonIcon-3ROm8CN_.js";import"./Button-B0vw6L6Y.js";import"./Label-BxqZ_ZKL.js";import"./Hidden-B4gYX-5R.js";import"./useLabel-CBMsOdfj.js";import"./useLabels-Ct9DPrzm.js";import"./useButton-BxyQuR6G.js";import"./usePress-G_f-yGs3.js";import"./textSelection-YDVKlEcY.js";import"./getMetaValue-DdY_cRuP.js";import"./index-BCk-FOZk.js";import"./LinkButton-DOm6-Hv2.js";import"./Link-BzCmGl14.js";import"./lodash-B1Cz28a2.js";import"./useApp-feNaD8Rw.js";import"./index-DDI0tmA0.js";import"./useAnalytics-5HekYuAO.js";import"./Button-ZhFC25M5.js";import"./CardHeader-5jaVB1Yh.js";import"./Divider-B7RWAGx-.js";import"./CardActions-T0OYseYH.js";import"./BottomLink-B6g-Q98z.js";import"./ArrowForward-DHMDe2Pe.js";import"./Box-CnkKIuW9.js";import"./styled-Cf-KLB6_.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
