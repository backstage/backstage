import{j as e}from"./iframe-Dp8v_Dt_.js";import{C as t}from"./CodeSnippet-DCfA8Ang.js";import{I as o}from"./InfoCard-CSfKo4na.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Dn4ovwjN.js";import"./CardContent-CJkvStjK.js";import"./ErrorBoundary-DBi5W2cx.js";import"./ErrorPanel-DyTtBpDT.js";import"./WarningPanel-Cu0mRvb3.js";import"./ExpandMore-DDbC977L.js";import"./AccordionDetails-pTX63HaQ.js";import"./index-B9sM2jn7.js";import"./Collapse-CgGqpuLX.js";import"./MarkdownContent-yJVrTq8L.js";import"./makeStyles-CXuZlD6m.js";import"./Grid-CAjlLqvr.js";import"./List-CGsnBXVO.js";import"./ListContext-CmrBQSJq.js";import"./ListItem-D4Ct_-TD.js";import"./ListItemText-BkP0mG0J.js";import"./CopyTextButton-BG4FADiW.js";import"./useCopyToClipboard-B5mY_y3i.js";import"./useMountedState-DZSlr5qA.js";import"./Tooltip-CWxpeleD.js";import"./useObjectRef-BMdFgWXI.js";import"./useOverlayTriggerState-Bqdu-v16.js";import"./utils-D1dem5_e.js";import"./useFocusRing-CNs5ucQU.js";import"./number-D_dCMQp5.js";import"./I18nProvider-sGzTRj-X.js";import"./useControlledState-C1VxP1c0.js";import"./useTooltipTriggerState-C7UUoxzP.js";import"./animation-CHDfCjtg.js";import"./useHover-BdZPAHzo.js";import"./ButtonIcon-Bhf-wEaK.js";import"./Button-DTKtDuH7.js";import"./Label-CnFis3UY.js";import"./Hidden-9zpKJfme.js";import"./useLabel-DofGnKws.js";import"./useLabels-D08yq33g.js";import"./useButton-BT9GlH7M.js";import"./usePress-CkXKMP1b.js";import"./textSelection-CIHvGMR4.js";import"./getMetaValue-Bp2OJ99Z.js";import"./index-9569GYu0.js";import"./LinkButton-CHR6SKHz.js";import"./Link-bQWgthyj.js";import"./lodash-DIFgYVFN.js";import"./useApp-DQPGeL76.js";import"./index-DAgBdbrS.js";import"./useAnalytics-BjCEFBxc.js";import"./Button-cxNxLlix.js";import"./CardHeader-CNZsYxyf.js";import"./Divider-7Wg5L8V2.js";import"./CardActions-AIaL9Icw.js";import"./BottomLink-CRoIUP7N.js";import"./ArrowForward-BSk-7lZF.js";import"./Box-BZ4lie7I.js";import"./styled-BwLwkkbm.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
