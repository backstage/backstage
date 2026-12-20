import{j as e}from"./iframe-wOQ48tvl.js";import{C as t}from"./CodeSnippet-B5EEVW6m.js";import{I as o}from"./InfoCard-DVnAs-zE.js";import"./preload-helper-PPVm8Dsz.js";import"./index-oMz7W1BC.js";import"./CardContent-Bgk3LfRE.js";import"./ErrorBoundary-1HXJs5I3.js";import"./ErrorPanel-B3VcVNFH.js";import"./WarningPanel-BVcm_EPT.js";import"./ExpandMore-0pBhHBJK.js";import"./AccordionDetails-DgWS6yew.js";import"./index-B9sM2jn7.js";import"./Collapse-DkHbvBvF.js";import"./MarkdownContent-od6q-CcZ.js";import"./makeStyles-B7eErhJf.js";import"./Grid-BJdWZwH0.js";import"./List-CwcmxN3u.js";import"./ListContext-CLpcAUcu.js";import"./ListItem-DTp-36bR.js";import"./ListItemText-B1IIllCc.js";import"./CopyTextButton-BAZlduck.js";import"./useCopyToClipboard-ds-jgxvy.js";import"./useMountedState-Dy6GbmhR.js";import"./Tooltip-DAeyAHxy.js";import"./useObjectRef-CBLoYG0b.js";import"./useOverlayTriggerState-DnHcqmJI.js";import"./utils-BMN5EPJK.js";import"./filterDOMProps-4WW7YgQ9.js";import"./openLink-BAlh8m2g.js";import"./number-CKjuzDMG.js";import"./I18nProvider-BWhHJcWj.js";import"./useFocusRing-ChoIdzON.js";import"./useControlledState-BrL7wu9M.js";import"./useTooltipTriggerState-Cwx-M42A.js";import"./animation-DJAkQpUR.js";import"./useHover-BAVrh_8W.js";import"./ButtonIcon-Rur7XhM3.js";import"./Button-CI5UUkhm.js";import"./Label-B5X2HxGe.js";import"./Hidden-vcBl7Guh.js";import"./useLabel-DT77pOmr.js";import"./useLabels-CqLv0P9p.js";import"./useButton-2sdE1FS7.js";import"./usePress-B1A3Gsr7.js";import"./textSelection-BSB1lUtl.js";import"./getMetaValue-BIdg-ha7.js";import"./index-D9pkheSS.js";import"./LinkButton-Bb_J6D1K.js";import"./Link-DhqErVGE.js";import"./lodash-CYjOpXtz.js";import"./useApp-BOCE9ydC.js";import"./index-BQPcki5D.js";import"./useAnalytics-CBz6ZGmL.js";import"./Button-CaZrP6Yn.js";import"./CardHeader-D36UL_ep.js";import"./Separator-CRuaMA-k.js";import"./Separator-B6K-GaZE.js";import"./CollectionBuilder-EIwtREYM.js";import"./CardActions-BDi_lWAV.js";import"./BottomLink-CSG4rci5.js";import"./ArrowForward-Bzf2g8F8.js";import"./Box-CVdVL-Lf.js";import"./styled-3QvkomJy.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
