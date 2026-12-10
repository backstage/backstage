import{j as e}from"./iframe-DTfmXPpm.js";import{C as t}from"./CodeSnippet-BRzKRvXc.js";import{I as o}from"./InfoCard-CPGrul6-.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Epv78v90.js";import"./CardContent-D1Qr9bYe.js";import"./ErrorBoundary-DUn7kIVb.js";import"./ErrorPanel-D1Mj0e0C.js";import"./WarningPanel-mhkknjqx.js";import"./ExpandMore-v2WDhdUp.js";import"./AccordionDetails-C0t9ogqm.js";import"./index-B9sM2jn7.js";import"./Collapse-CVMfeoVM.js";import"./MarkdownContent-BaOsgBL7.js";import"./makeStyles-ClrtBeWW.js";import"./Grid-D-QvY8qv.js";import"./List-BEtE5Qbz.js";import"./ListContext-CdqXco6W.js";import"./ListItem-2FKgHT5h.js";import"./ListItemText-CebG7-Hw.js";import"./CopyTextButton-kPMQYyEB.js";import"./useCopyToClipboard-Cw-SpErC.js";import"./useMountedState-CBVKaezA.js";import"./Tooltip-CWCFpClW.js";import"./useObjectRef-C4luBamB.js";import"./useOverlayTriggerState-D9XJyLBk.js";import"./utils-ffgtD381.js";import"./useFocusRing-BqxCzbta.js";import"./number-Daa5p_0D.js";import"./I18nProvider-Dpo33l_S.js";import"./useControlledState-CiVZQlR1.js";import"./useTooltipTriggerState-BHR2tkoJ.js";import"./animation-DVsKMEMG.js";import"./useHover-CmNWdnhZ.js";import"./ButtonIcon-CIMyA1sd.js";import"./Button-DIU8pWep.js";import"./Label-CF2RclEx.js";import"./Hidden-DV_HhHJ5.js";import"./useLabel-blSSjmpE.js";import"./useLabels-CLbCeLtg.js";import"./useButton-Ci7XcQl-.js";import"./usePress-xQ_wp1hb.js";import"./textSelection-CJTxHTTn.js";import"./getMetaValue-D50k4V05.js";import"./index-CyW16PuP.js";import"./LinkButton-BZQ-lHud.js";import"./Link-DmZQSPZ1.js";import"./lodash-BmYBWLz6.js";import"./useApp-BWK1BRpO.js";import"./index-CYLBq16X.js";import"./useAnalytics-BCgTPWba.js";import"./Button-BVxRuv23.js";import"./CardHeader-ZYW-SwBw.js";import"./Divider-BmeqNYp5.js";import"./CardActions-At06gzt8.js";import"./BottomLink-mJx6AykB.js";import"./ArrowForward-Cr5ND8zE.js";import"./Box-DMmENevo.js";import"./styled-Bhj8tEPj.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
