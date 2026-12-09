import{j as e}from"./iframe-CUQXiXDc.js";import{C as t}from"./CodeSnippet-q9CeLtJ7.js";import{I as o}from"./InfoCard-svNNQvh4.js";import"./preload-helper-PPVm8Dsz.js";import"./index-Dd4fi1Fq.js";import"./CardContent-WO94_Je5.js";import"./ErrorBoundary-ILJoDK2P.js";import"./ErrorPanel-D_4GB3c0.js";import"./WarningPanel-kePs-2YK.js";import"./ExpandMore-Dt5G0xIz.js";import"./AccordionDetails-kXdMUj7c.js";import"./index-B9sM2jn7.js";import"./Collapse-DhYZsXYh.js";import"./MarkdownContent-BfU5lMPn.js";import"./makeStyles-BVTMiyqn.js";import"./Grid-BL08bLsa.js";import"./List-BeLcPIeo.js";import"./ListContext-B47Zb2D9.js";import"./ListItem-FIp0NzeX.js";import"./ListItemText-hCJcdEXD.js";import"./CopyTextButton-DZcEr58b.js";import"./useCopyToClipboard-CDKXfl8y.js";import"./useMountedState-LdPVfDio.js";import"./Tooltip-Bo0A-Q9t.js";import"./useObjectRef-dBJURrSR.js";import"./useOverlayTriggerState-DIviif5U.js";import"./utils-BBP819Ef.js";import"./useFocusRing-C5owfsOC.js";import"./number-DaBBEI3G.js";import"./I18nProvider-C8KehtUU.js";import"./useControlledState-jAypMb1J.js";import"./useTooltipTriggerState-DJfBX-r4.js";import"./animation-09Y9if9e.js";import"./useHover-DY71O5fu.js";import"./ButtonIcon-BknpskHj.js";import"./Button-sbBGmnmI.js";import"./Label-DnWFUGRq.js";import"./Hidden-DNavN75L.js";import"./useLabel-D2bgC4WL.js";import"./useLabels-B56D7iEC.js";import"./useButton-D-o1B8BP.js";import"./usePress-xyHgSyOb.js";import"./textSelection-BGB4qkFx.js";import"./getMetaValue-7iKoEEAx.js";import"./index-Cza6bXNi.js";import"./LinkButton-D628nVh4.js";import"./Link-SXGAPr8E.js";import"./lodash-Bn1EaT8e.js";import"./useApp-mriwd8b_.js";import"./index-YXgyibvs.js";import"./useAnalytics-ChrshhQP.js";import"./Button-C67m0Bwa.js";import"./CardHeader-Be4Yxp-K.js";import"./Divider-BYVaQGhl.js";import"./CardActions-CP_vSxfw.js";import"./BottomLink-CYjgi-0M.js";import"./ArrowForward-CAA0MJWL.js";import"./Box-DDPyNlSW.js";import"./styled-CSoFuhvN.js";const fe={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
