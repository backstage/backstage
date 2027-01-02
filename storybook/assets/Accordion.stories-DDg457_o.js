import{r as c,d as te,R as T,aE as F,aF as k,j as e,B as g,p as ne}from"./iframe-BNlXRYEK.js";import{a2 as re,R}from"./index-CTeXAkpX.js";import{b as O,$ as ie}from"./Button-DL57RqGj.js";import{$ as oe,b as G,f as z,g as ae,a as M}from"./utils-BOTVp6ol.js";import{$ as se}from"./useEvent-2-avWBCx.js";import{d as W,g as ce,c as le,b as H,a as de}from"./useObjectRef-DbuQ1aef.js";import{$ as V}from"./useControlledState-J0ffX50J.js";import{a as q}from"./filterDOMProps-B5pX-HQm.js";import{b as U}from"./useFocusRing-B4X02W1m.js";import{$ as ue}from"./Heading-BI-Ve7aW.js";import{F as b}from"./Flex-_T2H1Ivz.js";import{T as x}from"./Text-BN6xgv4k.js";import{B as j}from"./Button-BMCh3WvN.js";import"./preload-helper-PPVm8Dsz.js";import"./Label-BNXZUxdo.js";import"./Hidden-35ClmOsw.js";import"./useLabel-Bi-1mg_K.js";import"./useLabels-D8N7RPXj.js";import"./number-CsVmoC8s.js";import"./I18nProvider-LLVvPA--.js";import"./useButton-BKYZAGsZ.js";import"./usePress-BTvEK9jY.js";import"./textSelection-FgOZP2xL.js";import"./openLink-AYZy-tfI.js";import"./getMetaValue-gTVstFQa.js";import"./useHover-BSW-c3fk.js";function pe(a,t,r){let{isDisabled:o}=a,s=W(),i=W(),l=ce(),m=c.useRef(null),f=c.useCallback(()=>{m.current=requestAnimationFrame(()=>{r.current&&r.current.setAttribute("hidden","until-found")}),te.flushSync(()=>{t.toggle()})},[r,t]);se(r,"beforematch",f);let h=c.useRef(null);return le(()=>{if(m.current&&cancelAnimationFrame(m.current),r.current&&!l){let n=r.current;h.current==null||typeof n.getAnimations!="function"?t.isExpanded?(n.removeAttribute("hidden"),n.style.setProperty("--disclosure-panel-width","auto"),n.style.setProperty("--disclosure-panel-height","auto")):(n.setAttribute("hidden","until-found"),n.style.setProperty("--disclosure-panel-width","0px"),n.style.setProperty("--disclosure-panel-height","0px")):t.isExpanded!==h.current&&(t.isExpanded?(n.removeAttribute("hidden"),n.style.setProperty("--disclosure-panel-width",n.scrollWidth+"px"),n.style.setProperty("--disclosure-panel-height",n.scrollHeight+"px"),Promise.all(n.getAnimations().map(P=>P.finished)).then(()=>{n.style.setProperty("--disclosure-panel-width","auto"),n.style.setProperty("--disclosure-panel-height","auto")}).catch(()=>{})):(n.style.setProperty("--disclosure-panel-width",n.scrollWidth+"px"),n.style.setProperty("--disclosure-panel-height",n.scrollHeight+"px"),window.getComputedStyle(n).height,n.style.setProperty("--disclosure-panel-width","0px"),n.style.setProperty("--disclosure-panel-height","0px"),Promise.all(n.getAnimations().map(P=>P.finished)).then(()=>n.setAttribute("hidden","until-found")).catch(()=>{}))),h.current=t.isExpanded}},[o,r,t.isExpanded,l]),c.useEffect(()=>()=>{m.current&&cancelAnimationFrame(m.current)},[]),{buttonProps:{id:s,"aria-expanded":t.isExpanded,"aria-controls":i,onPress:n=>{!o&&n.pointerType!=="keyboard"&&t.toggle()},isDisabled:o,onPressStart(n){n.pointerType==="keyboard"&&!o&&t.toggle()}},panelProps:{id:i,role:"group","aria-labelledby":s,"aria-hidden":!t.isExpanded,hidden:l?!t.isExpanded:void 0}}}function xe(a){let{allowsMultipleExpanded:t=!1,isDisabled:r=!1}=a,[o,s]=V(c.useMemo(()=>a.expandedKeys?new Set(a.expandedKeys):void 0,[a.expandedKeys]),c.useMemo(()=>a.defaultExpandedKeys?new Set(a.defaultExpandedKeys):new Set,[a.defaultExpandedKeys]),a.onExpandedChange);return c.useEffect(()=>{if(!t&&o.size>1){let i=o.values().next().value;i!=null&&s(new Set([i]))}}),{allowsMultipleExpanded:t,isDisabled:r,expandedKeys:o,setExpandedKeys:s,toggleKey(i){let l;t?(l=new Set(o),l.has(i)?l.delete(i):l.add(i)):l=new Set(o.has(i)?[]:[i]),s(l)}}}function ge(a){let[t,r]=V(a.isExpanded,a.defaultExpanded||!1,a.onExpandedChange);const o=c.useCallback(()=>{r(!0)},[r]),s=c.useCallback(()=>{r(!1)},[r]),i=c.useCallback(()=>{r(!t)},[r,t]);return{isExpanded:t,setExpanded:r,expand:o,collapse:s,toggle:i}}const J=c.createContext(null),he=c.forwardRef(function(t,r){let o=xe(t),s=G({...t,defaultClassName:"react-aria-DisclosureGroup",values:{isDisabled:o.isDisabled,state:o}}),i=q(t,{global:!0});return T.createElement(M.div,{...i,...s,ref:r,"data-disabled":t.isDisabled||void 0},T.createElement(J.Provider,{value:o},s.children))}),me=c.createContext(null),fe=c.createContext(null),Q=c.createContext(null),be=c.forwardRef(function(t,r){[t,r]=oe(t,r,me);let o=c.useContext(J),{id:s,...i}=t,l=W();s||=l;let m=o?o.expandedKeys.has(s):t.isExpanded,f=ge({...t,isExpanded:m,onExpandedChange(ee){o&&o.toggleKey(s),t.onExpandedChange?.(ee)}}),h=T.useRef(null),n=t.isDisabled||o?.isDisabled||!1,{buttonProps:P,panelProps:X}=pe({...t,isExpanded:m,isDisabled:n},f,h),{isFocusVisible:K,focusProps:Y}=U({within:!0}),L=G({...t,id:void 0,defaultClassName:"react-aria-Disclosure",values:{isExpanded:f.isExpanded,isDisabled:n,isFocusVisibleWithin:K,state:f}}),Z=q(i,{global:!0});return T.createElement(z,{values:[[O,{slots:{[ae]:{},trigger:P}}],[Q,{panelProps:X,panelRef:h}],[fe,f]]},T.createElement(M.div,{...H(Z,L,Y),ref:r,"data-expanded":f.isExpanded||void 0,"data-disabled":n||void 0,"data-focus-visible-within":K||void 0},L.children))}),Ae=c.forwardRef(function(t,r){let{role:o="group"}=t,{panelProps:s,panelRef:i}=c.useContext(Q),{isFocusVisible:l,focusProps:m}=U({within:!0}),f=G({...t,defaultClassName:"react-aria-DisclosurePanel",values:{isFocusVisibleWithin:l}}),h=q(t,{global:!0,labelable:!0});return T.createElement(M.div,{...H(h,f,s,m),ref:de(r,i),role:o,"data-focus-visible-within":l||void 0},T.createElement(z,{values:[[O,null]]},t.children))}),I={"bui-Accordion":"_bui-Accordion_1wjkk_20","bui-AccordionTrigger":"_bui-AccordionTrigger_1wjkk_32","bui-AccordionTriggerButton":"_bui-AccordionTriggerButton_1wjkk_40","bui-AccordionTriggerLabel":"_bui-AccordionTriggerLabel_1wjkk_64","bui-AccordionTriggerTitleIcon":"_bui-AccordionTriggerTitleIcon_1wjkk_74","bui-AccordionTriggerTitle":"_bui-AccordionTriggerTitle_1wjkk_74","bui-AccordionTriggerSubtitle":"_bui-AccordionTriggerSubtitle_1wjkk_94","bui-AccordionTriggerIcon":"_bui-AccordionTriggerIcon_1wjkk_106","bui-AccordionPanel":"_bui-AccordionPanel_1wjkk_117","bui-AccordionGroup":"_bui-AccordionGroup_1wjkk_123"},je=F()({styles:I,classNames:{root:"bui-Accordion"},bg:"provider",propDefs:{bg:{dataAttribute:!0,default:"neutral"},children:{},className:{}}}),ye=F()({styles:I,classNames:{root:"bui-AccordionTrigger",button:"bui-AccordionTriggerButton",label:"bui-AccordionTriggerLabel",titleIcon:"bui-AccordionTriggerTitleIcon",title:"bui-AccordionTriggerTitle",subtitle:"bui-AccordionTriggerSubtitle",icon:"bui-AccordionTriggerIcon"},propDefs:{className:{},icon:{},title:{},subtitle:{},children:{}}}),Te=F()({styles:I,classNames:{root:"bui-AccordionPanel"},propDefs:{className:{}}}),Pe=F()({styles:I,classNames:{root:"bui-AccordionGroup"},propDefs:{className:{},allowsMultiple:{default:!1}}}),d=c.forwardRef((a,t)=>{const{ownProps:r,restProps:o,dataAttributes:s}=k(je,a),{classes:i,childrenWithBgProvider:l}=r;return e.jsx(be,{ref:t,className:i.root,...s,...o,children:l})});d.displayName="Accordion";const u=c.forwardRef((a,t)=>{const{ownProps:r,restProps:o,dataAttributes:s}=k(ye,a),{classes:i,icon:l,title:m,subtitle:f,children:h}=r,n=h!=null&&typeof h!="boolean"&&h!=="";return e.jsx(ue,{ref:t,className:i.root,...s,...o,children:e.jsxs(ie,{slot:"trigger",className:i.button,children:[n?h:e.jsxs("span",{className:i.label,children:[e.jsxs("span",{className:i.title,children:[l&&e.jsx("span",{className:i.titleIcon,"aria-hidden":"true",children:l}),m]})," ",f&&e.jsx("span",{className:i.subtitle,children:f})]}),e.jsx(re,{className:i.icon,size:16,"aria-hidden":"true"})]})})});u.displayName="AccordionTrigger";const p=c.forwardRef((a,t)=>{const{ownProps:r,restProps:o,dataAttributes:s}=k(Te,a),{classes:i}=r;return e.jsx(Ae,{ref:t,className:i.root,...s,...o})});p.displayName="AccordionPanel";const $=c.forwardRef((a,t)=>{const{ownProps:r,restProps:o,dataAttributes:s}=k(Pe,a),{classes:i,allowsMultiple:l}=r;return e.jsx(he,{ref:t,allowsMultipleExpanded:l,className:i.root,...s,...o})});$.displayName="AccordionGroup";d.__docgenInfo={description:`A collapsible section that reveals or hides its content when the trigger is activated.

@public`,methods:[],displayName:"Accordion",props:{bg:{required:!1,tsType:{name:"union",raw:"'neutral' | 'danger' | 'warning' | 'success'",elements:[{name:"literal",value:"'neutral'"},{name:"literal",value:"'danger'"},{name:"literal",value:"'warning'"},{name:"literal",value:"'success'"}]},description:""},children:{required:!0,tsType:{name:"ReactNode"},description:""},className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};u.__docgenInfo={description:`The clickable heading that toggles the visibility of an accordion panel.

@public`,methods:[],displayName:"AccordionTrigger",props:{className:{required:!1,tsType:{name:"string"},description:""},icon:{required:!1,tsType:{name:"ReactElement"},description:"Decorative icon displayed before the title."},title:{required:!1,tsType:{name:"string"},description:""},subtitle:{required:!1,tsType:{name:"string"},description:""},children:{required:!1,tsType:{name:"ReactNode"},description:"Custom content that replaces the icon, title, and subtitle."}},composes:["Omit"]};p.__docgenInfo={description:`The content area of an accordion that is revealed when the trigger is activated.

@public`,methods:[],displayName:"AccordionPanel",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};$.__docgenInfo={description:`A container that groups multiple Accordion items, optionally allowing several panels to be expanded at once.

@public`,methods:[],displayName:"AccordionGroup",props:{className:{required:!1,tsType:{name:"string"},description:""},allowsMultiple:{required:!1,tsType:{name:"boolean"},description:`Whether multiple accordions can be expanded at the same time.
@defaultValue false`}},composes:["Omit"]};const y=()=>e.jsxs(g,{children:[e.jsx(x,{as:"p",children:"It's the edge of the world and all of Western civilization"}),e.jsx(x,{as:"p",children:"The sun may rise in the East, at least it settled in a final location"}),e.jsx(x,{as:"p",children:"It's understood that Hollywood sells Californication"})]}),A=ne.meta({title:"Backstage UI/Accordion",component:d}),v=A.story({render:()=>e.jsxs(d,{children:[e.jsx(u,{title:"Toggle Panel"}),e.jsx(p,{children:e.jsx(y,{})})]})}),w=A.story({render:()=>e.jsxs(d,{children:[e.jsx(u,{title:"Advanced Settings",subtitle:"Configure additional options"}),e.jsx(p,{children:e.jsx(y,{})})]})}),E=A.story({render:()=>e.jsxs(d,{defaultExpanded:!0,children:[e.jsx(u,{icon:e.jsx(R,{color:"var(--bui-fg-negative)"}),title:"Deployment failed",subtitle:"Production"}),e.jsx(p,{children:e.jsx(x,{children:"The service did not respond to health checks."})})]})}),B=A.story({render:()=>e.jsx("div",{style:{maxWidth:"280px"},children:e.jsxs($,{children:[e.jsxs(d,{children:[e.jsx(u,{icon:e.jsx(R,{color:"var(--bui-fg-warning)"}),title:"Deployment requires approval",subtitle:"payments-production-eu-west-1-replica"}),e.jsx(p,{children:"Contact a reviewer."})]}),e.jsxs(d,{isDisabled:!0,children:[e.jsx(u,{icon:e.jsx(R,{}),title:"Deployment failed",subtitle:"Logs unavailable"}),e.jsx(p,{children:"Logs"})]})]})})}),C=A.story({render:()=>e.jsxs(d,{children:[e.jsx(u,{children:e.jsxs(g,{children:[e.jsx(x,{as:"div",variant:"body-large",weight:"bold",children:"Custom Multi-line Trigger"}),e.jsx(x,{as:"div",variant:"body-medium",color:"secondary",children:"Click to expand additional details and configuration options"})]})}),e.jsx(p,{children:e.jsx(y,{})})]})}),D=A.story({render:()=>e.jsxs(d,{defaultExpanded:!0,children:[e.jsx(u,{title:"Toggle Panel"}),e.jsx(p,{children:e.jsx(y,{})})]})}),N=A.story({render:()=>e.jsxs($,{children:[e.jsxs(d,{children:[e.jsx(u,{title:"First Panel"}),e.jsx(p,{children:e.jsx(g,{children:e.jsx(x,{as:"p",children:"It's the edge of the world and all of Western civilization"})})})]}),e.jsxs(d,{children:[e.jsx(u,{title:"Second Panel"}),e.jsx(p,{children:e.jsx(g,{children:e.jsx(x,{as:"p",children:"The sun may rise in the East, at least it settled in a final location"})})})]}),e.jsxs(d,{children:[e.jsx(u,{title:"Third Panel"}),e.jsx(p,{children:e.jsx(g,{children:e.jsx(x,{as:"p",children:"It's understood that Hollywood sells Californication"})})})]})]})}),_=A.story({render:()=>e.jsxs($,{allowsMultiple:!0,children:[e.jsxs(d,{children:[e.jsx(u,{title:"First Panel"}),e.jsx(p,{children:e.jsx(g,{children:e.jsx(x,{as:"p",children:"It's the edge of the world and all of Western civilization"})})})]}),e.jsxs(d,{children:[e.jsx(u,{title:"Second Panel"}),e.jsx(p,{children:e.jsx(g,{children:e.jsx(x,{as:"p",children:"The sun may rise in the East, at least it settled in a final location"})})})]}),e.jsxs(d,{children:[e.jsx(u,{title:"Third Panel"}),e.jsx(p,{children:e.jsx(g,{children:e.jsx(x,{as:"p",children:"It's understood that Hollywood sells Californication"})})})]})]})}),S=A.story({render:()=>e.jsxs(b,{direction:"column",gap:"4",children:[e.jsx("div",{style:{maxWidth:"600px"},children:"Accordions automatically detect their parent bg context and increment the neutral level by 1. No prop is needed on the accordion -- it's fully automatic."}),e.jsxs(b,{direction:"column",gap:"4",children:[e.jsx(x,{children:"Default (no container)"}),e.jsxs(d,{defaultExpanded:!0,children:[e.jsx(u,{title:"Toggle Panel"}),e.jsxs(p,{children:[e.jsx(y,{}),e.jsxs(b,{mt:"3",gap:"2",children:[e.jsx(j,{children:"Action"}),e.jsx(j,{variant:"secondary",children:"Cancel"})]})]})]})]}),e.jsxs(g,{bg:"neutral",p:"4",children:[e.jsx(x,{children:"Neutral 1 container"}),e.jsx(b,{mt:"2",children:e.jsxs(d,{defaultExpanded:!0,children:[e.jsx(u,{title:"Auto (neutral-2)"}),e.jsxs(p,{children:[e.jsx(y,{}),e.jsxs(b,{mt:"3",gap:"2",children:[e.jsx(j,{children:"Action"}),e.jsx(j,{variant:"secondary",children:"Cancel"})]})]})]})})]}),e.jsx(g,{bg:"neutral",children:e.jsxs(g,{bg:"neutral",p:"4",children:[e.jsx(x,{children:"Neutral 2 container"}),e.jsx(b,{mt:"2",children:e.jsxs(d,{defaultExpanded:!0,children:[e.jsx(u,{title:"Auto (neutral-3)"}),e.jsxs(p,{children:[e.jsx(y,{}),e.jsxs(b,{mt:"3",gap:"2",children:[e.jsx(j,{children:"Action"}),e.jsx(j,{variant:"secondary",children:"Cancel"})]})]})]})})]})}),e.jsx(g,{bg:"neutral",children:e.jsx(g,{bg:"neutral",children:e.jsxs(g,{bg:"neutral",p:"4",children:[e.jsx(x,{children:"Neutral 3 container"}),e.jsx(b,{mt:"2",children:e.jsxs(d,{defaultExpanded:!0,children:[e.jsx(u,{title:"Auto (neutral-3)"}),e.jsxs(p,{children:[e.jsx(y,{}),e.jsxs(b,{mt:"3",gap:"2",children:[e.jsx(j,{children:"Action"}),e.jsx(j,{variant:"secondary",children:"Cancel"})]})]})]})})]})})})]})});v.input.parameters={...v.input.parameters,docs:{...v.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Accordion>
      <AccordionTrigger title="Toggle Panel" />
      <AccordionPanel>
        <Content />
      </AccordionPanel>
    </Accordion>
})`,...v.input.parameters?.docs?.source}}};w.input.parameters={...w.input.parameters,docs:{...w.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Accordion>
      <AccordionTrigger title="Advanced Settings" subtitle="Configure additional options" />
      <AccordionPanel>
        <Content />
      </AccordionPanel>
    </Accordion>
})`,...w.input.parameters?.docs?.source}}};E.input.parameters={...E.input.parameters,docs:{...E.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Accordion defaultExpanded>
      <AccordionTrigger icon={<RiErrorWarningLine color="var(--bui-fg-negative)" />} title="Deployment failed" subtitle="Production" />
      <AccordionPanel>
        <Text>The service did not respond to health checks.</Text>
      </AccordionPanel>
    </Accordion>
})`,...E.input.parameters?.docs?.source}}};B.input.parameters={...B.input.parameters,docs:{...B.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <div style={{
    maxWidth: '280px'
  }}>
      <AccordionGroup>
        <Accordion>
          <AccordionTrigger icon={<RiErrorWarningLine color="var(--bui-fg-warning)" />} title="Deployment requires approval" subtitle="payments-production-eu-west-1-replica" />
          <AccordionPanel>Contact a reviewer.</AccordionPanel>
        </Accordion>
        <Accordion isDisabled>
          <AccordionTrigger icon={<RiErrorWarningLine />} title="Deployment failed" subtitle="Logs unavailable" />
          <AccordionPanel>Logs</AccordionPanel>
        </Accordion>
      </AccordionGroup>
    </div>
})`,...B.input.parameters?.docs?.source}}};C.input.parameters={...C.input.parameters,docs:{...C.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Accordion>
      <AccordionTrigger>
        <Box>
          <Text as="div" variant="body-large" weight="bold">
            Custom Multi-line Trigger
          </Text>
          <Text as="div" variant="body-medium" color="secondary">
            Click to expand additional details and configuration options
          </Text>
        </Box>
      </AccordionTrigger>
      <AccordionPanel>
        <Content />
      </AccordionPanel>
    </Accordion>
})`,...C.input.parameters?.docs?.source}}};D.input.parameters={...D.input.parameters,docs:{...D.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Accordion defaultExpanded>
      <AccordionTrigger title="Toggle Panel" />
      <AccordionPanel>
        <Content />
      </AccordionPanel>
    </Accordion>
})`,...D.input.parameters?.docs?.source}}};N.input.parameters={...N.input.parameters,docs:{...N.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <AccordionGroup>
      <Accordion>
        <AccordionTrigger title="First Panel" />
        <AccordionPanel>
          <Box>
            <Text as="p">
              It's the edge of the world and all of Western civilization
            </Text>
          </Box>
        </AccordionPanel>
      </Accordion>
      <Accordion>
        <AccordionTrigger title="Second Panel" />
        <AccordionPanel>
          <Box>
            <Text as="p">
              The sun may rise in the East, at least it settled in a final
              location
            </Text>
          </Box>
        </AccordionPanel>
      </Accordion>
      <Accordion>
        <AccordionTrigger title="Third Panel" />
        <AccordionPanel>
          <Box>
            <Text as="p">
              It's understood that Hollywood sells Californication
            </Text>
          </Box>
        </AccordionPanel>
      </Accordion>
    </AccordionGroup>
})`,...N.input.parameters?.docs?.source}}};_.input.parameters={..._.input.parameters,docs:{..._.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <AccordionGroup allowsMultiple>
      <Accordion>
        <AccordionTrigger title="First Panel" />
        <AccordionPanel>
          <Box>
            <Text as="p">
              It's the edge of the world and all of Western civilization
            </Text>
          </Box>
        </AccordionPanel>
      </Accordion>
      <Accordion>
        <AccordionTrigger title="Second Panel" />
        <AccordionPanel>
          <Box>
            <Text as="p">
              The sun may rise in the East, at least it settled in a final
              location
            </Text>
          </Box>
        </AccordionPanel>
      </Accordion>
      <Accordion>
        <AccordionTrigger title="Third Panel" />
        <AccordionPanel>
          <Box>
            <Text as="p">
              It's understood that Hollywood sells Californication
            </Text>
          </Box>
        </AccordionPanel>
      </Accordion>
    </AccordionGroup>
})`,..._.input.parameters?.docs?.source}}};S.input.parameters={...S.input.parameters,docs:{...S.input.parameters?.docs,source:{originalSource:`meta.story({
  render: () => <Flex direction="column" gap="4">
      <div style={{
      maxWidth: '600px'
    }}>
        Accordions automatically detect their parent bg context and increment
        the neutral level by 1. No prop is needed on the accordion -- it's fully
        automatic.
      </div>
      <Flex direction="column" gap="4">
        <Text>Default (no container)</Text>
        <Accordion defaultExpanded>
          <AccordionTrigger title="Toggle Panel" />
          <AccordionPanel>
            <Content />
            <Flex mt="3" gap="2">
              <Button>Action</Button>
              <Button variant="secondary">Cancel</Button>
            </Flex>
          </AccordionPanel>
        </Accordion>
      </Flex>
      <Box bg="neutral" p="4">
        <Text>Neutral 1 container</Text>
        <Flex mt="2">
          <Accordion defaultExpanded>
            <AccordionTrigger title="Auto (neutral-2)" />
            <AccordionPanel>
              <Content />
              <Flex mt="3" gap="2">
                <Button>Action</Button>
                <Button variant="secondary">Cancel</Button>
              </Flex>
            </AccordionPanel>
          </Accordion>
        </Flex>
      </Box>
      <Box bg="neutral">
        <Box bg="neutral" p="4">
          <Text>Neutral 2 container</Text>
          <Flex mt="2">
            <Accordion defaultExpanded>
              <AccordionTrigger title="Auto (neutral-3)" />
              <AccordionPanel>
                <Content />
                <Flex mt="3" gap="2">
                  <Button>Action</Button>
                  <Button variant="secondary">Cancel</Button>
                </Flex>
              </AccordionPanel>
            </Accordion>
          </Flex>
        </Box>
      </Box>
      <Box bg="neutral">
        <Box bg="neutral">
          <Box bg="neutral" p="4">
            <Text>Neutral 3 container</Text>
            <Flex mt="2">
              <Accordion defaultExpanded>
                <AccordionTrigger title="Auto (neutral-3)" />
                <AccordionPanel>
                  <Content />
                  <Flex mt="3" gap="2">
                    <Button>Action</Button>
                    <Button variant="secondary">Cancel</Button>
                  </Flex>
                </AccordionPanel>
              </Accordion>
            </Flex>
          </Box>
        </Box>
      </Box>
    </Flex>
})`,...S.input.parameters?.docs?.source}}};const Qe=["Default","WithSubtitle","WithIcon","NarrowTriggers","CustomTrigger","DefaultExpanded","GroupSingleOpen","GroupMultipleOpen","AutoBg"];export{S as AutoBg,C as CustomTrigger,v as Default,D as DefaultExpanded,_ as GroupMultipleOpen,N as GroupSingleOpen,B as NarrowTriggers,E as WithIcon,w as WithSubtitle,Qe as __namedExportsOrder};
