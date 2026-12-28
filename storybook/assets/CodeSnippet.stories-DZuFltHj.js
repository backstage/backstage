import{j as e}from"./iframe-CCmbtHkd.js";import{C as t}from"./CodeSnippet-BBswQ5Ei.js";import{I as o}from"./InfoCard-Bosi7L1v.js";import"./preload-helper-PPVm8Dsz.js";import"./index-mE4K84wM.js";import"./CardContent-CjCBltGI.js";import"./ErrorBoundary-BFo91Wfb.js";import"./ErrorPanel-DZBQ5PbX.js";import"./WarningPanel-DZZ4rPly.js";import"./ExpandMore-DBnSHa5g.js";import"./AccordionDetails-wMifOWf0.js";import"./index-B9sM2jn7.js";import"./Collapse-NZIb_-HC.js";import"./MarkdownContent--RR6CEsb.js";import"./makeStyles-js4Y9p03.js";import"./Grid-50IFksx-.js";import"./List-C1H_sfXE.js";import"./ListContext-CHp8u9A9.js";import"./ListItem-Be38Fh1G.js";import"./ListItemText-DAkGxyEP.js";import"./CopyTextButton-CIQS5RnY.js";import"./useCopyToClipboard-DNZzOlBW.js";import"./useMountedState-DJBMfL0X.js";import"./Tooltip-3iHOxtRP.js";import"./useObjectRef-ChiROROT.js";import"./useOverlayTriggerState-CEuq1blY.js";import"./utils-DXiOxQAM.js";import"./filterDOMProps-Dtayo38N.js";import"./openLink-Df-HDoBh.js";import"./number-CZ-G-uzB.js";import"./I18nProvider-K3A6EqLd.js";import"./useFocusRing-DdQYL9Tw.js";import"./useControlledState-CZPpSca_.js";import"./useTooltipTriggerState-_56ewbUu.js";import"./animation-DxlfGNHF.js";import"./useHover-D9bATm2k.js";import"./ButtonIcon-C5G8DDDy.js";import"./Button-BwGp70jI.js";import"./Label-D4hQ9kpa.js";import"./Hidden-DkKRqrky.js";import"./useLabel-DfRnM2A-.js";import"./useLabels-BSVd0Nkd.js";import"./useButton-DS-hDHX_.js";import"./usePress-CsWhCoxf.js";import"./textSelection-Qgp-OgiZ.js";import"./getMetaValue-BEted3jP.js";import"./index-CK4p-q5h.js";import"./LinkButton-D3P3tHk3.js";import"./Link-nyPAt9r0.js";import"./lodash-BbT_vlFs.js";import"./useApp-4YkUv3BD.js";import"./index-BcpZDzK2.js";import"./useAnalytics--U83tD0T.js";import"./Button-BqB5Vopx.js";import"./CardHeader-sBZJSL4m.js";import"./Separator-BF1WX001.js";import"./Separator-DuVEeCjo.js";import"./CollectionBuilder-DDmQTebG.js";import"./CardActions-DmijNyZb.js";import"./BottomLink-BoaD_LhK.js";import"./ArrowForward-CpiYS8j4.js";import"./Box-8pIwo5zj.js";import"./styled-B-PzB-WI.js";const Ie={title:"Data Display/CodeSnippet",component:t,tags:["!manifest"]},l={width:300},r=`const greeting = "Hello";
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
