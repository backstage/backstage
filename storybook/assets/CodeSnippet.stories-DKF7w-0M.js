import{j as e}from"./iframe-JKEAQgqv.js";import{C as t}from"./CodeSnippet-AQ4tJOVN.js";import{I as o}from"./InfoCard-C1zCN0_4.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BSks-Xvp.js";import"./CardContent-DGjf-9Q7.js";import"./ErrorBoundary-BtVOsTJh.js";import"./ErrorPanel-PVGJm0HF.js";import"./WarningPanel-Crn-oZQS.js";import"./ExpandMore-BAIt1MQc.js";import"./AccordionDetails-DYF6Eh22.js";import"./index-B9sM2jn7.js";import"./Collapse-CaN6QUlP.js";import"./MarkdownContent-yQFpwiWM.js";import"./makeStyles-3tSbU9PW.js";import"./Grid-eroz3ZRH.js";import"./List-BQjDPMLi.js";import"./ListContext-B6fiiOO4.js";import"./ListItem-CuhhgBaR.js";import"./ListItemText-BMznHfzj.js";import"./CopyTextButton-C_VqlCth.js";import"./useCopyToClipboard-EXD7dSQo.js";import"./useMountedState-CKk2oh65.js";import"./Tooltip-CISMnK3w.js";import"./useObjectRef-CVQgzBmI.js";import"./useOverlayTriggerState-BUhnrOWO.js";import"./utils-CFEXL_oF.js";import"./filterDOMProps-D3ytXdYl.js";import"./openLink-BHuhiuNo.js";import"./number-Dz5LQf61.js";import"./I18nProvider-2GEg0x1u.js";import"./useFocusRing-DwEcJWft.js";import"./useControlledState-Cl2jDhHE.js";import"./useTooltipTriggerState-1dqeMHJy.js";import"./animation-C1xTAfzJ.js";import"./useHover-Yg3evMYN.js";import"./ButtonIcon-BtuvVURU.js";import"./Button-C_eHCUOn.js";import"./Label-CLLdin76.js";import"./Hidden-hZYiuswn.js";import"./useLabel-BseNi7VN.js";import"./useLabels-ATCUyhQ7.js";import"./useButton-cYd91GN7.js";import"./usePress-BkXN7C2q.js";import"./textSelection-o5a6Uuyp.js";import"./getMetaValue-CCmEcMF9.js";import"./index-CW48VUp-.js";import"./LinkButton-C57r0PUW.js";import"./Link-BvzeDwvO.js";import"./lodash-BWjfBRkZ.js";import"./useApp-DaM75zxO.js";import"./index-H8_hJWT6.js";import"./useAnalytics-wh69FjkP.js";import"./Button-BU0NLnyG.js";import"./CardHeader-5QMd3d_y.js";import"./Separator-Dtm156j5.js";import"./Separator-BRHS_vu1.js";import"./CollectionBuilder-BIIj-two.js";import"./CardActions-BWOpCJ-j.js";import"./BottomLink-ASWqvyP1.js";import"./ArrowForward-EFN5FE-t.js";import"./Box-kIVDYx5b.js";import"./styled-Nawc0AZJ.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
