import{j as e}from"./iframe-CpWFrTv6.js";import{C as t}from"./CodeSnippet-BtyWKOZP.js";import{I as o}from"./InfoCard-CtM-pd48.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DNwdOTNG.js";import"./CardContent-CIq0Azzd.js";import"./ErrorBoundary-DjsWGhYH.js";import"./ErrorPanel-C08a8ERF.js";import"./WarningPanel-D-4QF34e.js";import"./ExpandMore-BvJ5njRe.js";import"./AccordionDetails-Cm7w17Ko.js";import"./index-B9sM2jn7.js";import"./Collapse-C-ygiXrm.js";import"./MarkdownContent-DCvkoxkf.js";import"./makeStyles-CCPj-u6P.js";import"./Grid-DhlLsH_3.js";import"./List-bF5gwweP.js";import"./ListContext-Cb6NnFp9.js";import"./ListItem-tUNMvU-N.js";import"./ListItemText-C0E4OBOJ.js";import"./CopyTextButton-BIkL_Bzy.js";import"./useCopyToClipboard-CzZaD510.js";import"./useMountedState-Ba0ZEmvz.js";import"./Tooltip-CxmR2GKI.js";import"./useObjectRef-Dh2gEfa6.js";import"./useOverlayTriggerState-BO3IAucX.js";import"./utils-CDT9tY2S.js";import"./filterDOMProps-B_LRQ0gi.js";import"./openLink-CRSUmF9H.js";import"./number-BCCt_cUM.js";import"./I18nProvider-CRirKOMA.js";import"./useFocusRing-pSbT8Kry.js";import"./useControlledState-CaNP8dJw.js";import"./useTooltipTriggerState-DESMJc6F.js";import"./animation-Bv-wAIBN.js";import"./useHover-7UHS_zKF.js";import"./ButtonIcon-CQHl6QCn.js";import"./Button-DlvouDm0.js";import"./Label-Bvv7VhQS.js";import"./Hidden-Dcs5W3HO.js";import"./useLabel-D_sXTCHO.js";import"./useLabels-B3ziwJR7.js";import"./useButton-DcEy7E7O.js";import"./usePress-CWnBa2pr.js";import"./textSelection-DvdllXPZ.js";import"./getMetaValue-B5v1OLn3.js";import"./index-DFeG4DRW.js";import"./LinkButton-8TrjxZ_p.js";import"./Link-DyMed6wB.js";import"./lodash-dCeCRnk5.js";import"./useApp-Y5vqdHcZ.js";import"./index-D7Tj90YG.js";import"./useAnalytics-DNFcRVyM.js";import"./Button-CHJsmpwo.js";import"./CardHeader-6riR71EP.js";import"./Separator-Bz3lofdk.js";import"./Separator-CUJZv3av.js";import"./CollectionBuilder-Cb0-NFfG.js";import"./CardActions-ClkaJW9V.js";import"./BottomLink-CkfEbqA3.js";import"./ArrowForward-DKXti0lw.js";import"./Box-CnyjrPsv.js";import"./styled-Bx-xf_P6.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
