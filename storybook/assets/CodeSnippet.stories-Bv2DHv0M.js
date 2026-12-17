import{j as e}from"./iframe-jjS6eylU.js";import{C as t}from"./CodeSnippet-DpdcdwzD.js";import{I as o}from"./InfoCard-ub9hBc_p.js";import"./preload-helper-PPVm8Dsz.js";import"./index-DFUZIDsJ.js";import"./CardContent-BvIsOeXg.js";import"./ErrorBoundary-CxnQr1pl.js";import"./ErrorPanel-CB2MM9hz.js";import"./WarningPanel-QKfOm9xq.js";import"./ExpandMore-BVp63ih6.js";import"./AccordionDetails-C7zs3Ivf.js";import"./index-B9sM2jn7.js";import"./Collapse-CuRumWu9.js";import"./MarkdownContent-BoZlj4tk.js";import"./makeStyles-DN9JAPld.js";import"./Grid-CQz9jQxQ.js";import"./List-BzIcHIAl.js";import"./ListContext-Dhd9NGVb.js";import"./ListItem-DVjV1uef.js";import"./ListItemText-CTWoTwm1.js";import"./CopyTextButton-5KHw_VmI.js";import"./useCopyToClipboard-CE9YCBsc.js";import"./useMountedState-DKknUJ8k.js";import"./Tooltip-BuI2VGA0.js";import"./useObjectRef-D2Ev3rzQ.js";import"./useOverlayTriggerState-Dd6FZ7-V.js";import"./utils-CgYfUuxp.js";import"./filterDOMProps-D8vGlrkp.js";import"./openLink-DbbFQ-i4.js";import"./number-BpJKL9Q2.js";import"./I18nProvider-rnOrZR3I.js";import"./useFocusRing-Ci208nbI.js";import"./useControlledState-BNPefBBH.js";import"./useTooltipTriggerState-0G5MszG_.js";import"./animation-DNWrAyMu.js";import"./useHover-CXpcPMUR.js";import"./ButtonIcon-Cicek75R.js";import"./Button-Aj1toD23.js";import"./Label-Cp4PCFaA.js";import"./Hidden-ChOPstBT.js";import"./useLabel-B22XEMGN.js";import"./useLabels-B0nMMSsU.js";import"./useButton-C6_Q6Etp.js";import"./usePress-miOwHerq.js";import"./textSelection-D6bSn2LK.js";import"./getMetaValue-CDNIumLV.js";import"./index-DSTCsFbJ.js";import"./LinkButton-BAtGxFEQ.js";import"./Link-Bq5mCG1n.js";import"./lodash-H2NsgfGU.js";import"./useApp-CrE6HD3o.js";import"./index-DaftK5RQ.js";import"./useAnalytics-e-3YDOc0.js";import"./Button-Cw40zE1t.js";import"./CardHeader-DLIbrHhr.js";import"./Separator-Bz7mba-Z.js";import"./Separator-BzO6aV3v.js";import"./CollectionBuilder-0diN7SdR.js";import"./CardActions-BUvYej9N.js";import"./BottomLink-DpC6__Lj.js";import"./ArrowForward-C9d4lXgD.js";import"./Box-BeqrArCB.js";import"./styled-BnRj0rUc.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
