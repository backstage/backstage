import{j as e}from"./iframe-CD2zXzcs.js";import{C as t}from"./CodeSnippet-BQbC8eso.js";import{I as o}from"./InfoCard-DJl3rGHN.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Dl8vGag4.js";import"./CardContent-BmdIVFW3.js";import"./ErrorBoundary-Q2m4Ga4C.js";import"./ErrorPanel-DojAdK_1.js";import"./WarningPanel-Or6BtJ3B.js";import"./ExpandMore-CWfnKJsy.js";import"./AccordionDetails-Dxf6O6Mk.js";import"./index-B9sM2jn7.js";import"./Collapse-Ck2TRCsE.js";import"./MarkdownContent-CgAIAM3b.js";import"./makeStyles-CT29PzW4.js";import"./Grid-CZwobmWM.js";import"./List-yPf__Dqy.js";import"./ListContext-Iz-zyCow.js";import"./ListItem-BihC3at1.js";import"./ListItemText-C5pU5F9z.js";import"./CopyTextButton-DcDyfMyY.js";import"./useCopyToClipboard-C-m6LzF_.js";import"./useMountedState-D9BIT7C_.js";import"./Tooltip-D2LorJG_.js";import"./useObjectRef-DJRh9JGT.js";import"./useOverlayTriggerState-2Em1B9I2.js";import"./utils-Cj-oO68f.js";import"./filterDOMProps-Umtix6XL.js";import"./openLink-BXXgcBlN.js";import"./number-D1CSN5V1.js";import"./I18nProvider-C7ftY33w.js";import"./useFocusRing-W3-tBIz4.js";import"./useControlledState-CRXFSynv.js";import"./useTooltipTriggerState-CaheGJEl.js";import"./animation-BsP_TlyG.js";import"./useHover-B3zKue9k.js";import"./ButtonIcon-CJivZjOU.js";import"./Button-BB9k1ggQ.js";import"./Label-ChYh3kUK.js";import"./Hidden-CrgFtWjX.js";import"./useLabel-WQDOiWnm.js";import"./useLabels-BNWSunDM.js";import"./useButton-DKhLijhh.js";import"./usePress-DaROBpOK.js";import"./textSelection-DYEgcXW1.js";import"./getMetaValue-mx_gdn-H.js";import"./index-BspdXi3g.js";import"./LinkButton-JSDJKjBK.js";import"./Link-B4oycd41.js";import"./lodash-B4l-vJgg.js";import"./useApp-BMLpxTTn.js";import"./index-Beao2-J4.js";import"./useAnalytics-C4W8stco.js";import"./Button-D_wnNpxI.js";import"./CardHeader-BdIUs8dT.js";import"./Separator-B7KkTfWM.js";import"./Separator-DOjR7akC.js";import"./CollectionBuilder-Cyq6pSSF.js";import"./CardActions-B0bphYP-.js";import"./BottomLink-UZLjXWor.js";import"./ArrowForward-BQiEgKv-.js";import"./Box-DzCkmBZm.js";import"./styled-B9gxmXwu.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
