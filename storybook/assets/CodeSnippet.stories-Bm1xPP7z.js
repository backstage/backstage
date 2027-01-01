import{j as e}from"./iframe-CHr1Mr1f.js";import{C as t}from"./CodeSnippet-kT4KyHIJ.js";import{I as o}from"./InfoCard-DKfv2kLV.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CEKu_5XJ.js";import"./CardContent-ofgF9V1A.js";import"./ErrorBoundary-DcJyB8xq.js";import"./ErrorPanel-DgSeMzHl.js";import"./WarningPanel-0RasdcnB.js";import"./ExpandMore-YKfpHTjm.js";import"./AccordionDetails-86dN8Xxm.js";import"./index-B9sM2jn7.js";import"./Collapse-BwEsgqMY.js";import"./MarkdownContent-C-PxRCcw.js";import"./makeStyles-I4qZRc5T.js";import"./Grid-IY0GxIsZ.js";import"./List-Vhe0YpHJ.js";import"./ListContext-ggTsW6Ct.js";import"./ListItem-DBLnvCik.js";import"./ListItemText-CfAncwA_.js";import"./CopyTextButton-CSmlYjNl.js";import"./useCopyToClipboard-D1MJ8B7C.js";import"./useMountedState-B8B2JbaS.js";import"./Tooltip-DwYcGC8Q.js";import"./useObjectRef-Bwaql2A-.js";import"./useOverlayTriggerState-cbgtZx68.js";import"./utils-BQYiFMzT.js";import"./filterDOMProps-DBDzakSp.js";import"./openLink-CVvHQPVr.js";import"./number-CcMRBCSw.js";import"./I18nProvider-SNg35ZO9.js";import"./useFocusRing-BEkBZy44.js";import"./useControlledState-Bsrldiy7.js";import"./useTooltipTriggerState-fBS4lVGx.js";import"./animation-DZyExQU9.js";import"./useHover-CXN9QW42.js";import"./ButtonIcon-DtQyDTCc.js";import"./Button-AjRFD5Xt.js";import"./Label-CsfiQ6Mu.js";import"./Hidden-FmCdvfs2.js";import"./useLabel-DT-iQ2A7.js";import"./useLabels-B69CyS5u.js";import"./useButton-Dh9ZeKZt.js";import"./usePress-Bb4jHhEZ.js";import"./textSelection-BF-nAtVR.js";import"./getMetaValue-BHwnTTcn.js";import"./index-DT31fbvd.js";import"./LinkButton-Dal91h07.js";import"./Link-CQPE6qHF.js";import"./lodash-BKXc0qWz.js";import"./useApp-p0gqFo6E.js";import"./index-BiPFgPXy.js";import"./useAnalytics-DmKch0fc.js";import"./Button-CyY0MYIH.js";import"./CardHeader-CjfVbYHw.js";import"./Separator-5lYVQHfb.js";import"./Separator-BZfU-5n-.js";import"./CollectionBuilder-w1yDqpXj.js";import"./CardActions-DPe3X5lb.js";import"./BottomLink-DA_hJWzG.js";import"./ArrowForward-DL8lx3dP.js";import"./Box-CGjaBcsL.js";import"./styled-DzYR3Bc0.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
