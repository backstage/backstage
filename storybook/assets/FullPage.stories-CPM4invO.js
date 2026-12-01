import{aD as x,r as b,aE as f,j as e,p as P}from"./iframe-DTfmXPpm.js";import{T as y}from"./TestRouter-D6dRZ78M.js";import{P as l}from"./PluginHeader-0Du9JZ6p.js";import{C as p}from"./Container-Cso-QUaq.js";import{T as t}from"./Text-cy8SmlRf.js";import{B as j}from"./BUIProvider-CmuyUARH.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CYLBq16X.js";import"./index-CyW16PuP.js";import"./utils-ffgtD381.js";import"./useObjectRef-C4luBamB.js";import"./useCollection-Ct2mWh4s.js";import"./useFocusRing-BqxCzbta.js";import"./Hidden-DV_HhHJ5.js";import"./keyboard-Cq6o3mmx.js";import"./getMetaValue-D50k4V05.js";import"./FocusScope-X72M6_qb.js";import"./useEvent-DmscAqdU.js";import"./I18nProvider-Dpo33l_S.js";import"./usePress-xQ_wp1hb.js";import"./textSelection-CJTxHTTn.js";import"./useControlledState-CiVZQlR1.js";import"./Link-B92F_x9m.js";import"./useLink-DwxzKCN4.js";import"./useHover-CmNWdnhZ.js";import"./useLocalizedStringFormatter-BjxeraMD.js";import"./Button-DIU8pWep.js";import"./Label-CF2RclEx.js";import"./useLabel-blSSjmpE.js";import"./useLabels-CLbCeLtg.js";import"./number-Daa5p_0D.js";import"./useButton-Ci7XcQl-.js";import"./Menu-D7msQJk1.js";import"./Autocomplete-K7aJgTEL.js";import"./useLoadMoreSentinel-DTrwFVZQ.js";import"./Input-DSrUDDaH.js";import"./ListBox-Cur4m_eL.js";import"./SelectionIndicator-Cm7NG_wO.js";import"./Text-BfxkMrz6.js";import"./useListState-DeyZrwIj.js";import"./Dialog-CQ37ndXz.js";import"./Heading-DLSsCmoL.js";import"./useOverlayTriggerState-D9XJyLBk.js";import"./VisuallyHidden-DQcd3o2Z.js";import"./animation-DVsKMEMG.js";import"./SearchField-ng_Qd47k.js";import"./FieldError-BVwKaYTY.js";import"./Form-OUPfwMlQ.js";import"./useFormValidation-CCZF8gOD.js";import"./useTextField-viY6r-i2.js";import"./useField-Bb0u3_la.js";import"./useFormReset-CJA97n-2.js";import"./Virtualizer-LZWGN9Y1.js";import"./useFilter-Dxyi5dT9.js";import"./getNodeText-Dqq4Aa_Y.js";import"./BUIRoutingProvider-WwcXd4bA.js";import"./Link-BHIfvR69.js";import"./Tooltip-CWCFpClW.js";import"./useTooltipTriggerState-BHR2tkoJ.js";import"./VisuallyHidden-3hg7ZPC_.js";import"./Tabs-D4LtjSNn.js";import"./useHasTabbableChild-BGN8PcsR.js";const w={"bui-FullPage":"_bui-FullPage_caxn1_20"},T=x()({styles:w,classNames:{root:"bui-FullPage"},propDefs:{className:{}}}),r=b.forwardRef((i,n)=>{const{ownProps:h,restProps:d}=f(T,i),{classes:g}=h;return e.jsx("main",{ref:n,className:g.root,...d})});r.__docgenInfo={description:`A component that fills the remaining viewport height below the Header.

The FullPage component consumes the \`--bui-header-height\` CSS custom property
set by the Header component to calculate its height as
\`calc(100dvh - var(--bui-header-height, 0px))\`. Content inside the FullPage
scrolls independently while the Header stays visible.

@public`,methods:[],displayName:"FullPage",props:{className:{required:!1,tsType:{name:"string"},description:""}},composes:["Omit"]};const m=P.meta({title:"Backstage UI/FullPage",component:r,parameters:{layout:"fullscreen"}}),c=i=>e.jsx(y,{children:e.jsx(j,{children:e.jsx(i,{})})}),F=[{id:"overview",label:"Overview",href:"/overview"},{id:"checks",label:"Checks",href:"/checks"},{id:"tracks",label:"Tracks",href:"/tracks"},{id:"campaigns",label:"Campaigns",href:"/campaigns"}],u=Array.from({length:20},(i,n)=>e.jsx(t,{as:"p",children:"Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quos. Pellentesque habitant morbi tristique senectus et netus et malesuada fames ac turpis egestas. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua."},n)),o=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{style:{backgroundColor:"#c3f0ff"},children:e.jsx(p,{children:e.jsx(t,{as:"p",children:"This content fills the remaining viewport height below the Header."})})})]})}),a=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin"}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"h2",variant:"title-medium",children:"Scrollable Content"}),e.jsx(t,{as:"p",children:"The content below scrolls independently while the Header stays pinned at the top."}),u]})})]})}),s=m.story({decorators:[c],render:()=>e.jsxs(e.Fragment,{children:[e.jsx(l,{title:"My Plugin",tabs:F}),e.jsx(r,{children:e.jsxs(p,{children:[e.jsx(t,{as:"p",children:"The FullPage height adjusts automatically when the Header includes tabs, thanks to the ResizeObserver measuring the Header's actual height."}),u]})})]})});o.input.parameters={...o.input.parameters,docs:{...o.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage style={{
      backgroundColor: '#c3f0ff'
    }}>
        <Container>
          <Text as="p">
            This content fills the remaining viewport height below the Header.
          </Text>
        </Container>
      </FullPage>
    </>
})`,...o.input.parameters?.docs?.source}}};a.input.parameters={...a.input.parameters,docs:{...a.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" />
      <FullPage>
        <Container>
          <Text as="h2" variant="title-medium">
            Scrollable Content
          </Text>
          <Text as="p">
            The content below scrolls independently while the Header stays
            pinned at the top.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...a.input.parameters?.docs?.source}}};s.input.parameters={...s.input.parameters,docs:{...s.input.parameters?.docs,source:{originalSource:`meta.story({
  decorators: [withRouter],
  render: () => <>
      <PluginHeader title="My Plugin" tabs={tabs} />
      <FullPage>
        <Container>
          <Text as="p">
            The FullPage height adjusts automatically when the Header includes
            tabs, thanks to the ResizeObserver measuring the Header's actual
            height.
          </Text>
          {paragraphs}
        </Container>
      </FullPage>
    </>
})`,...s.input.parameters?.docs?.source}}};const De=["Default","WithScrollableContent","WithTabs"];export{o as Default,a as WithScrollableContent,s as WithTabs,De as __namedExportsOrder};
